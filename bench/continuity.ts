/** Observational comparison of one analyzer revision against the working tree. */
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'
import postcss from 'postcss'
import { measureAlternating } from './alternating.js'
import { benchmarkSettings } from './settings.js'
import type { findContinuityIssues } from '../src/core/continuity.js'

const revision = process.argv[2]
if (!revision || !/^[a-f0-9]{7,40}$/i.test(revision)) {
  throw new Error('Pass an explicit baseline commit hash: tsx bench/continuity.ts <commit>')
}
const rootDirectory = fileURLToPath(new URL('../', import.meta.url))
async function analyzer(commit?: string): Promise<typeof findContinuityIssues> {
  const result = await build({
    entryPoints: [fileURLToPath(new URL('../src/core/continuity.ts', import.meta.url))],
    plugins: commit
      ? [
          {
            name: 'baseline-source',
            setup(builder) {
              // Use the baseline's local helpers (including the media parser) too.
              // Both analyzers can then share their installed external dependencies.
              builder.onLoad({ filter: /\.ts$/ }, ({ path }) => {
                const file = relative(rootDirectory, path).split(sep).join('/')
                if (!file.startsWith('src/')) return
                const contents = execFileSync('git', ['show', `${commit}:${file}`], {
                  cwd: rootDirectory,
                  encoding: 'utf8',
                })
                return { contents, loader: 'ts' }
              })
            },
          },
        ]
      : [],
    bundle: true,
    platform: 'node',
    format: 'esm',
    write: false,
  })
  const module = await import(
    `data:text/javascript;base64,${Buffer.from(result.outputFiles[0]!.text).toString('base64')}`
  )
  return module.findContinuityIssues
}
const baseline = await analyzer(revision)
const current = await analyzer()
const { iterations, warmup } = benchmarkSettings(process.env)

// Component-specific breakpoints coexist in a built stylesheet even when
// each individual component has just two layouts. Include repeated shorthand
// values and unrelated, unchanged declarations alongside the real seams.
for (const count of [20, 200]) {
  const css = Array.from({ length: count }, (_, index) => {
    const selector = `.component-${index}`
    return `${selector} { display: grid; gap: 4vw 2vw; padding: 2vw; }
      @media (min-width: ${360 + index * 4}px) {
        ${selector} { gap: 2vw 2vw; padding: 3vw; }
      }`
  }).join('\n')
  const root = postcss.parse(css)
  const expected = baseline(root)
  assert.equal(expected.length, count)
  assert.deepEqual(current(root), expected)
  const [baselineMs, currentMs] = await measureAlternating(
    [() => Promise.resolve(baseline(root)), () => Promise.resolve(current(root))],
    iterations,
    warmup,
  )
  console.log(
    JSON.stringify({
      node: process.version,
      baseline: revision,
      breakpoints: count,
      distribution: 'one per component',
      selectors: count,
      findings: expected.length,
      iterations,
      warmup,
      baselineMs,
      currentMs,
    }),
  )
}

for (const count of [2, 40]) {
  for (const mixedPriority of [false, true]) {
    const css = Array.from(
      { length: count },
      (_, breakpoint) =>
        `@media (min-width: ${320 + breakpoint * 20}px) {` +
        Array.from(
          { length: 30 },
          (_, selector) =>
            `.card-${selector} { left: calc(${count - breakpoint}vw + var(--adaptive-root-gutter))${mixedPriority && breakpoint % 2 ? ' !important' : ''} }`,
        ).join('\n') +
        '}',
    ).join('\n')
    // This rule is inactive at the regular probes and adds its own distant seam.
    const root = postcss.parse(
      mixedPriority
        ? `${css}\n@media (min-width: 100000px) { .card-0 { left: 1px !important } }`
        : css,
    )
    const expected = baseline(root)
    assert.ok(expected.length > 0, 'Corpus must exercise real findings')
    assert.deepEqual(current(root), expected)
    const times = await measureAlternating(
      [() => Promise.resolve(baseline(root)), () => Promise.resolve(current(root))],
      iterations,
      warmup,
    )
    console.log(
      JSON.stringify({
        node: process.version,
        baseline: revision,
        breakpoints: count,
        distantBreakpoint: mixedPriority ? 100000 : null,
        priority: mixedPriority ? 'alternating-important' : 'normal',
        selectors: 30,
        findings: expected.length,
        iterations,
        warmup,
        baselineMs: times[0],
        currentMs: times[1],
      }),
    )
  }
}
console.log('Only the analyzer is timed. Both revisions use the same external dependencies.')
