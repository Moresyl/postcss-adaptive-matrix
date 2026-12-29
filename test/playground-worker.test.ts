import { afterEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { SAMPLES } from '../docs/.vitepress/theme/playground-samples'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

async function compile(css: string, options: string) {
  vi.resetModules()
  const postMessage = vi.fn()
  const scope = { postMessage, onmessage: undefined as unknown as (event: unknown) => void }
  vi.stubGlobal('self', scope)
  await import('../docs/.vitepress/theme/compiler.worker')
  scope.onmessage({ data: { css, options } })
  expect(postMessage).toHaveBeenCalledOnce()
  return postMessage.mock.calls[0]![0]
}

describe('playground compiler worker', () => {
  it.each(["''", "'   '", "new Error('')", "new Error('\\n\\t')"])(
    'reports an observable failure for a blank thrown message: %s',
    async (value) => {
      const result = await compile('.card { padding: 24px }', `(() => { throw ${value} })()`)
      expect(result).toEqual({
        error: 'Configuration or compilation failed with an unreadable error.',
      })
    },
  )

  it('recovers on the same worker after an unprintable thrown value', async () => {
    const postMessage = vi.fn()
    const scope = { postMessage, onmessage: undefined as unknown as (event: unknown) => void }
    vi.stubGlobal('self', scope)
    await import('../docs/.vitepress/theme/compiler.worker')
    const css = '.card { padding: 24px }'
    scope.onmessage({ data: { css, options: '(() => { throw Object.create(null) })()' } })
    scope.onmessage({ data: { css, options: '{ profiles: { app: 375 } }' } })
    expect(postMessage).toHaveBeenCalledTimes(2)
    expect(postMessage.mock.calls[0]![0]).toEqual({
      error: 'Configuration or compilation failed with an unreadable error.',
    })
    const recovered = postMessage.mock.calls[1]![0]
    expect(recovered.error).toBeUndefined()
    expect(recovered.css).toBe('.card { padding: calc(6.4vw) }')
    expect(recovered.warnings).toEqual([])
    expect(recovered.duration).toBeGreaterThanOrEqual(0)
  })

  it.each(['playground.md', 'playground.zh-CN.md'])(
    'compiles the preset expression documented in %s',
    async (page) => {
      const markdown = readFileSync(new URL(`../docs/${page}`, import.meta.url), 'utf8')
      const expression = /`(appPcPreset\([^`]+\))`/.exec(markdown)?.[1]
      expect(expression).toBeDefined()
      const result = await compile('.card { padding: 24px }', expression!)
      expect(result.error).toBeUndefined()
      expect(result.css).toContain('6.4vw')
    },
  )

  it.each(SAMPLES)('compiles the actual $label page sample', async (sample) => {
    const result = await compile(sample.css, sample.options)
    expect(result.error).toBeUndefined()
    expect(result.css).toBeTypeOf('string')
    expect(result.duration).toBeGreaterThanOrEqual(0)
    if (sample.label === 'A warning worth having') {
      expect(result.warnings.length).toBeGreaterThan(0)
      expect(result.warnings[0].line).toBeGreaterThan(0)
    } else {
      expect(result.warnings).toEqual([])
    }
    if (sample.label === 'App + desktop') {
      expect(result.css).toContain('3.33333vw')
      expect(result.css).toContain('min-width: 768px')
    }
    if (sample.label === 'Unbounded fluid') {
      expect(result.css).toContain('padding: calc(6.4vw)')
      expect(result.css).toContain('font-size: calc(0.65rem + 1.49333vw)')
      expect(result.css).not.toContain('clamp(')
    }
    if (sample.label === 'Static text') {
      expect(result.css).toContain('font-size: calc(2rem)')
      expect(result.css).toContain('line-height: calc(2.75rem)')
      expect(result.css).toContain('margin-bottom: calc(4.26667vw)')
      expect(result.css).not.toContain('clamp(')
    }
  })

  it('relates the generated declarations to source lines and real feature data', async () => {
    const result = await compile('.panel {\n  padding: 24px;\n  border: 1px solid;\n}', '{}')
    expect(result.report).toMatchObject({
      total: 1,
      previewClass: 'panel',
      seams: [],
      seamCount: 0,
      changes: [
        {
          selector: '.panel',
          prop: 'padding',
          line: 2,
          before: '24px',
          after: 'clamp(20.48px, 6.4vw, 30.72px)',
        },
      ],
    })
    expect(result.report.features).toContainEqual(
      expect.objectContaining({ title: 'vw', chrome: '26' }),
    )
  })

  it('includes actual size drops and handles unmodified rules', async () => {
    const { report } = await compile(
      '.tile { margin: 30px }\n@media (min-width: 600px) { .tile { margin: 4px } }',
      '{}',
    )
    expect(report.seamCount).toBe(1)
    expect(report.seams[0]).toMatchObject({ selector: '.tile', prop: 'margin', width: 600 })
    expect(report.seams[0].above).toBeLessThan(report.seams[0].below)
    const unchanged = await compile('.chip { display: grid; }', '{}')
    expect(unchanged.report).toMatchObject({ total: 0, changes: [], previewClass: 'chip' })
    expect((await compile('body > * { display: none }', '{}')).report.previewClass).toBe('card')
  })

  it('bounds the declaration list without truncating the stylesheet', async () => {
    const input = Array.from({ length: 125 }, (_, i) => `.item-${i} { padding: 24px }`).join('\n')
    const result = await compile(input, '{}')
    expect(result.report.total).toBe(125)
    expect(result.report.changes).toHaveLength(100)
    expect(result.css).toContain('.item-124')
  })

  it('compiles optional-bound configuration into serializable results', async () => {
    const result = await compile('.card { padding: 24px }', '{ profiles: { app: 375 } }')
    expect(result.css).toContain('6.4vw')
    expect(result.error).toBeUndefined()
    expect(result.duration).toBeGreaterThanOrEqual(0)
    expect(structuredClone(result)).toEqual(result)
  })

  it('makes public configuration helpers available', async () => {
    const result = await compile('.card { padding: 24px }', 'defineConfig()')
    expect(result.css).toBeTypeOf('string')
    expect(result.error).toBeUndefined()
  })

  it.each(['{', '(() => { throw new Error("invalid expression") })()'])(
    'reports expression failures without throwing across the worker boundary: %s',
    async (options) => {
      const result = await compile('.card { padding: 24px }', options)
      expect(result.error).toBeTypeOf('string')
      expect(result.css).toBeUndefined()
    },
  )

  it('reports CSS syntax failures', async () => {
    const result = await compile('/* styles */\n.card {', '{}')
    expect(result.error).toContain('Unclosed block')
    expect(result.errorLine).toBe(2)
  })

  it.each([
    'Object.create(null)',
    '{ toString() { throw new Error("conversion failed") } }',
    'Object.defineProperty(new Error(), "message", { get() { throw 42 } })',
  ])('reports thrown values even when their description fails: %s', async (value) => {
    const result = await compile('.card { padding: 24px }', `(() => { throw ${value} })()`)
    expect(result).toEqual({
      error: 'Configuration or compilation failed with an unreadable error.',
    })
    expect(structuredClone(result)).toEqual(result)
  })

  it.each(['null', '42', '"options"', '[]', 'new Date(0)', 'Promise.resolve({})', '() => ({})'])(
    'rejects a non-configuration expression result: %s',
    async (options) => {
      const result = await compile('.card { padding: 24px }', options)
      expect(result.error).toMatch(/Options must be an object/)
      expect(result.css).toBeUndefined()
      expect(result.duration).toBeUndefined()
      expect(structuredClone(result)).toEqual(result)
    },
  )

  it('keeps an omitted options result equivalent to zero configuration', async () => {
    const source = '.card { padding: 24px }'
    const omitted = await compile(source, 'undefined')
    const empty = await compile(source, '{}')
    expect(omitted.error).toBeUndefined()
    expect(omitted.css).toBe(empty.css)
    expect(omitted.warnings).toEqual(empty.warnings)
  })
})
