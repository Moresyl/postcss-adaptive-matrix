import type { Report } from './playground-report'

export interface CompilerResponse {
  css?: string
  warnings?: { text: string; line?: number }[]
  duration?: number
  error?: string
  errorLine?: number
  report?: Report
}

function validLine(line: unknown) {
  return typeof line === 'number' && Number.isSafeInteger(line) && line > 0
}

function validReport(value: unknown): value is Report {
  if (!value || typeof value !== 'object') return false
  const report = value as Partial<Report>
  const items = (rows: unknown, check: (row: Record<string, unknown>) => boolean) =>
    Array.isArray(rows) &&
    rows.length <= 100 &&
    Array.from(rows).every(
      (row: unknown) =>
        row !== null && typeof row === 'object' && check(row as Record<string, unknown>),
    )
  const strings = (row: Record<string, unknown>, keys: string[]) =>
    keys.every((key) => typeof row[key] === 'string')
  return (
    Number.isSafeInteger(report.total) &&
    report.total! >= 0 &&
    Number.isSafeInteger(report.seamCount) &&
    report.seamCount! >= 0 &&
    typeof report.previewClass === 'string' &&
    /^[a-z_][\w-]{0,63}$/i.test(report.previewClass) &&
    items(
      report.changes,
      (row) =>
        strings(row, ['selector', 'prop', 'after']) &&
        (row.before === null || typeof row.before === 'string') &&
        (row.line === null || validLine(row.line)),
    ) &&
    items(
      report.seams,
      (row) =>
        strings(row, ['selector', 'prop']) &&
        [row.width, row.below, row.above].every(Number.isFinite),
    ) &&
    items(report.features, (row) => strings(row, ['title', 'chrome', 'safari', 'firefox', 'proxy']))
  )
}

function validResponse(value: unknown): value is CompilerResponse {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
  const response = value as Record<string, unknown>
  if (response.report !== undefined && !validReport(response.report)) return false
  if ('css' in response && response.css !== undefined && typeof response.css !== 'string')
    return false
  if ('error' in response && response.error !== undefined && typeof response.error !== 'string')
    return false
  if (typeof response.error === 'string' && !response.error.trim()) return false
  if (response.errorLine !== undefined && (!response.error || !validLine(response.errorLine)))
    return false
  if (
    'duration' in response &&
    response.duration !== undefined &&
    (typeof response.duration !== 'number' ||
      !Number.isFinite(response.duration) ||
      response.duration < 0)
  )
    return false
  if ('warnings' in response && response.warnings !== undefined) {
    if (!Array.isArray(response.warnings)) return false
    if (
      Array.from(response.warnings).some(
        (warning: unknown) =>
          warning === null ||
          typeof warning !== 'object' ||
          typeof (warning as { text?: unknown }).text !== 'string' ||
          ('line' in warning && warning.line !== undefined && !validLine(warning.line)),
      )
    )
      return false
  }
  return typeof response.css === 'string' || typeof response.error === 'string'
}

/** Owns one disposable Worker, including startup failures and its deadline. */
export function createCompilerTask(
  createWorker: () => Worker,
  receive: (result: CompilerResponse) => void,
  fail: (reason: 'timeout' | 'worker' | Error) => void,
) {
  let worker: Worker | undefined
  let deadline: ReturnType<typeof setTimeout> | undefined

  function stop() {
    const previous = worker
    worker = undefined
    clearTimeout(deadline)
    deadline = undefined
    previous?.terminate()
  }

  function run(input: { css: string; options: string }) {
    stop()
    try {
      const current = createWorker()
      worker = current
      current.onmessage = (event: MessageEvent<CompilerResponse>) => {
        if (worker !== current) return
        if (!validResponse(event.data)) {
          stop()
          fail('worker')
          return
        }
        stop()
        receive(event.data)
      }
      current.onerror = () => {
        if (worker !== current) return
        stop()
        fail('worker')
      }
      current.onmessageerror = () => {
        if (worker !== current) return
        stop()
        fail('worker')
      }
      deadline = setTimeout(() => {
        if (worker !== current) return
        stop()
        fail('timeout')
      }, 5000)
      current.postMessage(input)
    } catch (error) {
      stop()
      let reason: 'worker' | Error = 'worker'
      try {
        const message = error instanceof Error ? String(error.message) : String(error)
        if (message.trim()) reason = new Error(message)
      } catch {
        // A host shim may throw a value that cannot describe itself.
      }
      fail(reason)
    }
  }

  return { run, stop }
}
