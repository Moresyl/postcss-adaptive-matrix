import type { Declaration, Root } from 'postcss'
import { detectFeatures, FEATURE_SUPPORT, findContinuityIssues } from '../../../src/index'

export interface Change {
  selector: string
  prop: string
  before: string | null
  after: string
  line: number | null
}

export interface Report {
  total: number
  changes: Change[]
  seams: { selector: string; prop: string; width: number; below: number; above: number }[]
  seamCount: number
  features: { title: string; chrome: string; safari: string; firefox: string; proxy: string }[]
  previewClass: string
}

// Limit material sent to the UI. The complete CSS remains available to copy.
const LIMIT = 100
export function report(root: Root, original: Map<Declaration, string>, css: string): Report {
  const changes: Change[] = []
  let total = 0
  let previewClass = ''
  root.walkDecls((declaration) => {
    const owner = declaration.parent
    const selector = owner?.type === 'rule' ? owner.selector : ''
    const before = original.get(declaration) ?? null
    if (before === declaration.value) return
    total++
    if (!previewClass) previewClass = /^\.([a-z_][\w-]{0,63})$/i.exec(selector)?.[1] ?? ''
    if (changes.length < LIMIT) {
      changes.push({
        selector,
        prop: declaration.prop,
        before,
        after: declaration.value,
        line: declaration.source?.start?.line ?? null,
      })
    }
  })
  if (!previewClass) {
    root.walkRules((rule) => {
      const simple = /^\.([a-z_][\w-]{0,63})$/i.exec(rule.selector)
      if (simple) {
        previewClass = simple[1]!
        return false
      }
    })
  }
  const issues = findContinuityIssues(root)
  const features = detectFeatures(css).map(({ feature }) => {
    const support: Partial<Record<string, string>> = FEATURE_SUPPORT[feature.source]
    return {
      title: feature.title,
      chrome: support.chrome ?? '—',
      safari: support.safari ?? '—',
      firefox: support.firefox ?? '—',
      proxy: feature.proxy ?? '',
    }
  })
  return {
    total,
    changes,
    previewClass: previewClass || 'card',
    seamCount: issues.length,
    seams: issues.slice(0, LIMIT).map(({ selector, prop, breakpoint, below, above }) => ({
      selector,
      prop,
      width: breakpoint,
      below: below.px,
      above: above.px,
    })),
    features,
  }
}
