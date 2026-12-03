/**
 * Client half trace.
 *
 * The desktop GUI's browser context cannot be reached from outside (its
 * launch token lives only in the desktop process), so a bug report from
 * there has no console attached. The client half therefore posts its
 * decisions — lifecycle, registration, hand-off, render states and errors —
 * to the host half's ring buffer (`POST /api/client-log`). Reading the buffer
 * back needs `debug: true` (`GET /api/client-log`), so a production install
 * never exposes it.
 *
 * The buffer is a debugging aid, not telemetry: nothing leaves the machine,
 * events are few, and every failure to report is swallowed.
 */
import { API_PREFIX } from '../shared/contract'

/** Longest string kept per field; stacks keep more. */
const TEXT_LIMIT = 400
const STACK_LIMIT = 1600
/** Events posted per second before later ones are dropped (a render loop must not flood). */
const RATE_LIMIT = 60

let seq = 0
let windowStart = 0
let windowCount = 0

function clip(value: string, limit: number): string {
  return value.length > limit ? `${value.slice(0, limit)}…` : value
}

/** Make a detail object JSON-safe and bounded: strings clipped, errors described, depth capped. */
export function safeDetail(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return null
  if (value instanceof Error) return describeError(value)
  if (typeof value === 'string') return clip(value, TEXT_LIMIT)
  if (typeof value === 'number' || typeof value === 'boolean') return value
  if (depth >= 3) return Array.isArray(value) ? `[array ${value.length}]` : '[object]'
  if (Array.isArray(value)) return value.slice(0, 20).map((item) => safeDetail(item, depth + 1))
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {}
    for (const [key, item] of Object.entries(value as Record<string, unknown>).slice(0, 30)) {
      if (typeof item === 'function') continue
      out[key] = safeDetail(item, depth + 1)
    }
    return out
  }
  return String(value)
}

/** Message and stack of a thrown value, bounded. */
export function describeError(error: unknown): { message: string; stack?: string; name?: string } {
  if (error instanceof Error) {
    return {
      name: error.name,
      message: clip(error.message, TEXT_LIMIT),
      ...(error.stack ? { stack: clip(error.stack, STACK_LIMIT) } : {}),
    }
  }
  return { message: clip(String(error), TEXT_LIMIT) }
}

/**
 * Post one trace event; never throws and never awaits.
 *
 * @param event - dotted name, e.g. `client.open`.
 * @param detail - small JSON-safe facts; functions and classes are dropped.
 */
export function report(event: string, detail?: Record<string, unknown>): void {
  try {
    if (typeof globalThis.fetch !== 'function') return
    const now = Date.now()
    // A new window every second; also when the clock went backwards.
    if (now < windowStart || now - windowStart > 1000) {
      windowStart = now
      windowCount = 0
    }
    windowCount += 1
    if (windowCount > RATE_LIMIT) return
    seq += 1
    const body = JSON.stringify({ event, detail: { seq, ...(safeDetail(detail) as Record<string, unknown> | null) } })
    void globalThis
      .fetch(`${API_PREFIX}/client-log`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
        keepalive: true,
      })
      .then((response) => void response.text())
      .catch(() => undefined)
  } catch {
    // reporting must never break the feature it reports on
  }
}

/**
 * Report uncaught errors and unhandled rejections of this page.
 *
 * @returns disposer that removes the listeners.
 */
export function installErrorReporting(): () => void {
  const onError = (event: ErrorEvent): void => {
    report('page.error', { message: event.message, filename: event.filename, line: event.lineno, error: describeError(event.error) })
  }
  const onRejection = (event: PromiseRejectionEvent): void => {
    report('page.unhandledrejection', { error: describeError(event.reason) })
  }
  globalThis.addEventListener?.('error', onError)
  globalThis.addEventListener?.('unhandledrejection', onRejection)
  return () => {
    globalThis.removeEventListener?.('error', onError)
    globalThis.removeEventListener?.('unhandledrejection', onRejection)
  }
}
