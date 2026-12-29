import { describe, expect, it } from 'vitest'
import { SAMPLES } from '../docs/.vitepress/theme/playground-samples'
import {
  initialDraft,
  readDraft,
  remember,
  sharedPrefix,
  shareDraft,
  validFile,
} from '../docs/.vitepress/theme/playground-state'
import { previewSource } from '../docs/.vitepress/theme/preview'

describe('playground drafts', () => {
  it.each(SAMPLES)('round trips the $label preset and Unicode CSS', (sample) => {
    const draft = {
      css: sample.css + '\n/* 中英 🎨 & # % */\n.x::after { content: "✓"; }',
      options: sample.options,
      sample: sample.id,
      width: 1440,
    }
    const shared = shareDraft(draft)!
    expect(shared.custom).toBe(false)
    expect(shared.hash).toMatch(/^#matrix-[\w-]+$/)
    expect(readDraft(shared.hash)).toEqual(draft)
  })

  it('never includes authored JavaScript, even when the CSS matches a sample', () => {
    const sample = SAMPLES[1]!
    const draft = { css: sample.css, options: 'customFactory()', sample: sample.id, width: 240 }
    const shared = shareDraft(draft)!
    expect(shared.custom).toBe(true)
    expect(
      Buffer.from(shared.hash.slice(sharedPrefix.length), 'base64url').toString(),
    ).not.toContain('customFactory')
    expect(readDraft(shared.hash)).toEqual({ ...draft, sample: 'default', options: '{}' })
  })

  it('detects the matching built-in configuration after manual edits', () => {
    const options = SAMPLES.find((sample) => sample.id === 'app-pc')!.options
    const shared = shareDraft({ css: '.a{}', sample: 'default', width: 1920, options })!
    expect(shared.custom).toBe(false)
    expect(readDraft(shared.hash)?.sample).toBe('app-pc')
  })

  it('shares viewport, target class and root font settings without configuration code', () => {
    const draft = {
      ...initialDraft(),
      css: '.title { font-size: 22px }',
      width: 1118,
      rootSize: 32,
      previewClass: 'title',
    }
    expect(readDraft(shareDraft(draft)!.hash)).toEqual(draft)
    const invalidClass = { ...draft, previewClass: 'title" hidden' }
    expect(readDraft(shareDraft(invalidClass)!.hash)?.previewClass).toBeUndefined()
  })

  it.each([
    { payload: [1, 'default', 'a{}', 375, null, 16, 'customFactory()'] },
    { payload: [1, 'default', 'a{}', 375, 'a" hidden', 16] },
    { payload: [1, 'default', 'a{}', 375, ['a'], 16] },
    { payload: [1, 'default', 'a{}', 375, 'a', '16'] },
    { payload: [1, 'default', 'a{}', 375, 'a', 999] },
    { payload: [1, 'customFactory()', 'a{}', 375, null, 16] },
    { payload: [1, '__proto__', 'a{}', 375, null, 16] },
    { payload: [2, 'default', '', 375, null, 16] },
    { payload: [1, 'default', {}, 375, null, 16] },
    { payload: [1, 'default', '', 375.2, null, 16] },
    { payload: [1, 'default', '', 239, null, 16] },
    { payload: [1, 'default', '', 1921, null, 16] },
    { payload: { options: 'customFactory()' } },
  ])('rejects unrecognized data $payload', ({ payload }) => {
    const hash = sharedPrefix + Buffer.from(JSON.stringify(payload)).toString('base64url')
    expect(readDraft(hash)).toBeNull()
  })

  it.each(['#other', '#matrix-', '#matrix-a', '#matrix-_w', '#matrix-%%%%', '#matrix-bnVsbA'])(
    'ignores malformed or unrelated fragment %s',
    (hash) => {
      expect(readDraft(hash)).toBeNull()
    },
  )

  it('limits both decoded input and encoded fragment sizes', () => {
    const draft = { options: '{}', sample: 'default', width: 768 }
    for (const css of ['a'.repeat(24001), '你'.repeat(8400), 'a'.repeat(18000)]) {
      expect(shareDraft({ ...draft, css })).toBeNull()
    }
    expect(readDraft(sharedPrefix + 'a'.repeat(24001))).toBeNull()
  })

  it('takes an in-memory copy for document navigation', () => {
    const original = initialDraft()
    const draft = { ...original, css: '.draft {}', width: 840 }
    remember(draft)
    draft.css = 'changed'
    expect(initialDraft()).toEqual({ ...original, css: '.draft {}', width: 840 })
    remember(original)
  })

  it('only imports CSS files up to 512 KiB', () => {
    expect(validFile({ name: 'buttons.CSS', size: 524288 })).toBe(true)
    expect(validFile({ name: 'buttons.css', size: 524289 })).toBe(false)
    expect(validFile({ name: 'buttons.css.js', size: 120 })).toBe(false)
  })
})

describe('isolated CSS specimen', () => {
  it('supports larger rem previews while limiting the possible root styles', () => {
    expect(previewSource('', 'hero', false, false, 32)).toContain('font-size: 32px')
    expect(previewSource('', 'hero', false, false, NaN)).toContain('font-size: 16px')
  })
  it('preserves genuine selectors and range queries while escaping raw end tags', () => {
    const css = '@media (width < 400px) { .hero > span { content: "</sTyLe><img src=x>"; } }'
    const source = previewSource(css, 'hero', true, true)
    expect(source).toContain('<html lang="zh-CN">')
    expect(source).toContain('<article class="hero">')
    expect(source).toContain('@media (width < 400px) { .hero > span')
    expect(source).toContain('\\3c /sTyLe>')
    expect(source.match(/<\/style/gi)).toHaveLength(2)
    expect(source).toContain("default-src 'none'")
    expect(source).toContain("style-src 'unsafe-inline'")
    expect(source).toContain("form-action 'none'")
  })

  it('does not turn a class into markup', () => {
    const source = previewSource('', 'hero" onclick="alert(1)', false, false)
    expect(source).toContain('<article class="card">')
    expect(source).not.toContain('onclick')
    expect(source).toContain('color-scheme: light')
  })
})
