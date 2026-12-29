import postcss, { CssSyntaxError, type Declaration } from 'postcss'
import { report } from './playground-report'
import * as matrix from '../../../src/index'

// Configuration is authored JavaScript. Run it away from the document so the
// UI can terminate a slow compilation, including a non-terminating callback.
const names = Object.keys(matrix).filter((name) => name !== 'default')
const values = names.map((name) => (matrix as Record<string, unknown>)[name])

self.onmessage = (event: MessageEvent<{ css: string; options: string }>) => {
  try {
    const start = performance.now()
    // Authored JavaScript expressions are an intentional playground feature.
    // eslint-disable-next-line @typescript-eslint/no-implied-eval
    const build = new Function(...names, `"use strict"; return (${event.data.options});`) as (
      ...helpers: unknown[]
    ) => unknown
    const config = build(...values) as matrix.AdaptiveMatrixOptions
    const from = 'playground.css'
    const root = postcss.parse(event.data.css, { from })
    const original = new Map<Declaration, string>()
    root.walkDecls((declaration) => {
      original.set(declaration, declaration.value)
    })
    const result = postcss([matrix.adaptiveMatrix(config)]).process(root, { from })
    const css = result.css
    self.postMessage({
      css,
      warnings: result.warnings().map((warning) => ({ text: warning.text, line: warning.line })),
      duration: performance.now() - start,
      report: report(root, original, css),
    })
  } catch (error) {
    let message = 'Configuration or compilation failed with an unreadable error.'
    let errorLine: number | undefined
    try {
      const description = error instanceof Error ? String(error.message) : String(error)
      if (description.trim()) message = description
      if (error instanceof CssSyntaxError) errorLine = error.line
    } catch {
      // Authored expressions may throw objects whose string conversion throws.
      // Keep the worker protocol usable even when describing the error fails.
    }
    self.postMessage(errorLine ? { error: message, errorLine } : { error: message })
  }
}
