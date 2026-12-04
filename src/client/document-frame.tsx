/**
 * The docu.md frame, independent of the surface it renders in.
 *
 * One iframe per surface, for as long as that surface is mounted. The first
 * document boots the viewer (theme, engine, fonts); every later document is
 * swapped in place through `OPEN_DOCUMENT` — no remount, no white boot screen
 * between two files, a switch costs one host read. The host half issues a
 * token per document and the frame switches to it, so relative images keep
 * resolving however long the view lives.
 *
 * What the user never sees: an iframe before it has painted. While the very
 * first render of a frame is on its way a themed overlay covers it, and a
 * render that does not report back within `RENDER_WATCHDOG_MS` turns into an
 * explicit card with a retry instead of a blank area. Later documents replace
 * the previous one in place, so there is nothing to cover.
 *
 * Both the right-column tab (`preview-tab`) and the conversation view
 * (`conversation-view`) build on it.
 *
 * @module dsh-plugin-zn-documd/client/document-frame
 */

import type { ReactElement } from 'react'
import { useEffect, useRef, useState } from 'react'
import type { Translate } from '@deepseek-ai/dsh-client-ui-slots'
import {
  API_PREFIX,
  VIEWER_PREFIX,
  formatFileAddress,
  type SessionResponse,
} from '../shared/contract'
import { PreviewApiError, createSession, readDocument, resolveThemeId, revokeSession } from './api'
import { postToViewer, readViewerMessage } from './iframe-bridge'
import type { DocumdLocaleKey } from './locales'
import { ErrorPane, LoadingPane } from './panes'
import { report } from './telemetry'
import { detectDarkAppearance, subscribeAppearance } from './theme'

/** The typed `t` seat of this plugin's locale namespace. */
export type DocumdTranslate = Translate<DocumdLocaleKey>

/**
 * How long a frame may take to report `VIEWER_RENDERED` before the plugin
 * stops waiting and says so. A cold boot is ~0.6–0.9 s; a warm swap ~50 ms.
 */
export const RENDER_WATCHDOG_MS = 12_000

/** What the frame tells its toolbar about the open. */
export interface DocumentFrameInfo {
  /** Known once the host issued a token (also while the text still loads). */
  readonly session: SessionResponse | undefined
  /** Whether the document is still on its way, or not yet painted. */
  readonly waiting: boolean
}

export interface DocumentFrameProps {
  /** The `dsh-resource://file/…` address to render. */
  readonly address: string
  /**
   * The session whose tab or view shows the frame. It authorizes addresses that
   * name no session of their own, so the host checks the file against that
   * session's workspace instead of the deployment default.
   */
  readonly sessionId?: string
  /** Version segment the viewer bundle is served under. */
  readonly assetVersion: string
  readonly t: DocumdTranslate
  /**
   * Open a linked document: the frame's own links resolve to a workspace path,
   * and this decides where that document shows.
   */
  readonly openResource: (address: string) => void
  /** Text the owner already read, so the frame does not read it twice. */
  readonly suppliedContent?: string
  /** Retry serial; changing it reloads the document from the host. */
  readonly attempt?: number
  /** Retry action for the failure card; `undefined` hides the card's button. */
  readonly onRetry?: () => void
  /** Rendered above the frame on every state change. */
  readonly toolbar?: (info: DocumentFrameInfo) => ReactElement | null
}

/** Everything the viewer needs for one document, plus what identifies it. */
interface FrameDocument {
  readonly address: string
  readonly token: string
  readonly filename: string
  /** Absolute path as the host reports it; the viewer echoes it as `documentKey`. */
  readonly path: string
  readonly content: string
  readonly themeId: string
  readonly session: SessionResponse
}

type Phase =
  | { readonly kind: 'idle' }
  /** Token or text still on its way; nothing has been shown in this frame yet. */
  | { readonly kind: 'loading' }
  /**
   * The document was handed to the frame. `rendered` flips when the viewer
   * reports it; until then the previous document stays visible (the overlay
   * only covers a frame that has never painted).
   */
  | { readonly kind: 'showing'; readonly doc: FrameDocument; readonly rendered: boolean }
  | {
      readonly kind: 'error'
      readonly message: string
      /** Machine-readable reason when the host refused the file. */
      readonly code?: string
      /** For `outside_workspace`: the roots the file would have to be inside. */
      readonly roots?: readonly string[]
      /** Whether the viewer itself failed: retrying then re-creates the frame. */
      readonly viewer: boolean
    }

/** Timings for one open, reported to `POST /api/metrics` (debug diagnostics). */
interface OpenTiming {
  readonly started: number
  readonly marks: Record<string, number>
  viewer?: Readonly<Record<string, number>>
}

/** Line the reader had reached, kept across hide/show and reopen. */
const scrollMemory = new Map<string, number>()

function nowMs(): number {
  return typeof performance !== 'undefined' ? performance.now() : Date.now()
}

function roundMs(value: number): number {
  return Math.round(value * 10) / 10
}

function describeError(error: unknown): string {
  if (error instanceof Error) return error.message
  return String(error)
}

/** The directory the viewer resolves relative assets against (keeps the slash). */
function fileDirOf(documentPath: string): string {
  const slash = documentPath.lastIndexOf('/')
  return slash >= 0 ? documentPath.slice(0, slash + 1) : ''
}

/**
 * The failure text of a refused open, in the viewer's language.
 *
 * The host answers with a machine-readable code; "outside the workspace" also
 * names the roots, because that is what tells the user which folder to open.
 * @param t - the plugin's translate seat.
 * @param state - the error state.
 * @returns the localized message.
 */
export function describeFailure(t: DocumdTranslate, state: { message: string; code?: string; roots?: readonly string[] }): string {
  if (state.code === 'stalled') {
    return t('viewer.stalled')
  }
  if (state.code === 'outside_workspace') {
    return t('viewer.outsideWorkspace', {
      message: state.message,
      roots: state.roots && state.roots.length > 0 ? state.roots.join('\n') : '—',
    })
  }
  return t('viewer.error', { message: state.message })
}

/**
 * Report one open's phase timings to the host.
 *
 * The host keeps them in memory and echoes them from `/api/diagnostics` while
 * `debug: true`; this is a diagnostics channel, so failures are ignored.
 */
function reportTiming(address: string, timing: OpenTiming | null): void {
  if (!timing) return
  try {
    void fetch(`${API_PREFIX}/metrics`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      keepalive: true,
      body: JSON.stringify({
        kind: 'open',
        address,
        timeline: { ...timing.marks, total: roundMs(nowMs() - timing.started) },
        viewer: timing.viewer,
      }),
    }).catch(() => {})
  } catch {
    // Telemetry must never affect the preview.
  }
}

/**
 * Nudge the compositor after a render.
 *
 * A large iframe inside a scrolled, sticky-positioned container can keep
 * showing its blank first layer until something forces a repaint (seen in
 * Electron shells as a white rectangle although the document is there). One
 * invisible opacity round-trip on the next two frames is that something, and
 * costs nothing when the frame painted fine.
 */
export function settleFrame(frame: HTMLIFrameElement | null): void {
  if (!frame || typeof requestAnimationFrame !== 'function') return
  frame.style.opacity = '0.999'
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      frame.style.opacity = ''
    })
  })
}

/**
 * What the page says about the frame, for the trace: whether it has a box,
 * whether its document has content, and what colour it painted.
 * @param frame - the viewer iframe.
 * @returns plain facts; every field is `null` when it cannot be read.
 */
export function frameFacts(frame: HTMLIFrameElement | null): Record<string, unknown> {
  const facts: Record<string, unknown> = { width: null, height: null, docHeight: null, bodyBackground: null, painted: null }
  if (!frame) return facts
  try {
    const box = frame.getBoundingClientRect()
    facts.width = Math.round(box.width)
    facts.height = Math.round(box.height)
    const doc = frame.contentDocument
    if (doc && doc.body) {
      facts.docHeight = doc.documentElement?.scrollHeight ?? null
      const style = doc.defaultView?.getComputedStyle(doc.body)
      facts.bodyBackground = style?.backgroundColor ?? null
      facts.painted = (doc.documentElement?.dataset.viewerReady ?? '') === '1'
    }
  } catch {
    // A frame from another origin, or already gone: nothing to report.
  }
  return facts
}

/**
 * Render files through the docu.md iframe, one frame per surface.
 * @param props - the address, copy, navigation helper and toolbar.
 * @returns the frame (under its toolbar), a loading line, or an explicit failure card.
 */
export function DocumentFrame(props: DocumentFrameProps): ReactElement {
  const { address, sessionId, assetVersion, t, openResource, suppliedContent, attempt = 0, onRetry, toolbar } = props
  const frameRef = useRef<HTMLIFrameElement | null>(null)
  /** Bumped to re-create the iframe (viewer failed to boot). */
  const [frameKey, setFrameKey] = useState(0)
  /**
   * The URL the current frame was created with, and the key it belongs to.
   * Later documents bring their own token through `OPEN_DOCUMENT`; changing
   * the `src` instead would navigate the frame and lose the booted viewer.
   */
  const frameSrcRef = useRef<{ key: number; src: string } | undefined>(undefined)
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const phaseRef = useRef<Phase>(phase)
  phaseRef.current = phase

  const addressRef = useRef(address)
  addressRef.current = address
  const openResourceRef = useRef(openResource)
  openResourceRef.current = openResource

  const deliveredRef = useRef('')
  /** Whether this frame ever painted a document (then nothing covers it again). */
  const paintedRef = useRef(false)
  const timingRef = useRef<OpenTiming | null>(null)
  const watchdogRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  /** The token of the document before the current one; revoked once the current one painted. */
  const supersededTokenRef = useRef<string | undefined>(undefined)
  const currentTokenRef = useRef<string | undefined>(undefined)
  /** The last document the host delivered, kept so a failed frame can be restarted on it. */
  const lastDocRef = useRef<FrameDocument | undefined>(undefined)

  const clearWatchdog = (): void => {
    if (watchdogRef.current !== null) {
      clearTimeout(watchdogRef.current)
      watchdogRef.current = null
    }
  }

  /** Give the viewer `RENDER_WATCHDOG_MS` to report `address`, then say so. */
  const armWatchdog = (address: string): void => {
    clearWatchdog()
    const started = timingRef.current?.started ?? nowMs()
    watchdogRef.current = setTimeout(() => {
      watchdogRef.current = null
      const current = phaseRef.current
      if (current.kind === 'showing' && !current.rendered && current.doc.address === address) {
        report('client.frame', { address, sessionId: sessionId ?? null, kind: 'watchdog', ms: roundMs(nowMs() - started), frame: frameFacts(frameRef.current) })
        setPhase({ kind: 'error', message: 'the viewer did not report a render in time', code: 'stalled', viewer: true })
      }
    }, RENDER_WATCHDOG_MS)
  }

  /** Hand a loaded document to the viewer, once per token. */
  const deliver = (doc: FrameDocument): void => {
    const frame = frameRef.current
    if (!frame || deliveredRef.current === doc.token) return
    deliveredRef.current = doc.token
    if (timingRef.current) {
      timingRef.current.marks.deliver = roundMs(nowMs() - timingRef.current.started)
    }
    const line = scrollMemory.get(doc.address)
    postToViewer(frame, {
      type: 'OPEN_DOCUMENT',
      token: doc.token,
      content: doc.content,
      filename: doc.filename,
      fileDir: fileDirOf(doc.path),
      ...(line && line > 1 ? { targetLine: line } : {}),
    })
  }
  const deliverRef = useRef(deliver)
  deliverRef.current = deliver

  const deliverCurrent = (): void => {
    const current = phaseRef.current
    if (current.kind === 'showing') deliverRef.current(current.doc)
  }

  // The watchdog belongs to the document, not to the component lifetime.
  useEffect(() => clearWatchdog, [])

  useEffect(() => {
    if (!address) {
      setPhase({ kind: 'error', message: 'this view has no file address', viewer: false })
      return
    }

    const controller = new AbortController()
    let live = true
    let issuedToken: string | undefined
    report('client.frame', { address, sessionId: sessionId ?? null, kind: 'loading' })

    const timing: OpenTiming = { started: nowMs(), marks: {} }
    const lap = (name: string): void => {
      timing.marks[name] = roundMs(nowMs() - timing.started)
    }

    // A frame that has never painted shows a themed placeholder instead of
    // the booting iframe; one that has keeps the previous document until the
    // next one is in.
    setPhase((previous) => (previous.kind === 'showing' ? { ...previous, rendered: true } : { kind: 'loading' }))
    timingRef.current = timing

    void (async () => {
      const session = await createSession(address, detectDarkAppearance(), controller.signal, sessionId, { frame: true })
      lap('session')
      if (!live) {
        revokeSession(session.token)
        return
      }
      issuedToken = session.token
      if (session.category !== 'viewer') {
        throw new Error(`the host classified this file as ${session.category}`)
      }

      const content = suppliedContent ?? (await readDocument(session.token, controller.signal)).content
      lap('content')
      if (!live) return
      report('client.frame', { address, sessionId: sessionId ?? null, kind: 'ready', ms: roundMs(nowMs() - timing.started), bytes: content.length })

      const doc: FrameDocument = {
        address,
        token: session.token,
        filename: session.filename,
        path: session.path,
        content,
        themeId: session.themeId,
        session,
      }
      supersededTokenRef.current = currentTokenRef.current !== doc.token ? currentTokenRef.current : undefined
      currentTokenRef.current = doc.token
      lastDocRef.current = doc
      timingRef.current = timing
      armWatchdog(address)
      setPhase({ kind: 'showing', doc, rendered: false })
      // The frame may already be there (a later document): hand it over right
      // away instead of waiting for an effect.
      deliver(doc)
    })().catch((error: unknown) => {
      if (!live) return
      clearWatchdog()
      report('client.frame', { address, sessionId: sessionId ?? null, kind: 'error', message: describeError(error), code: error instanceof PreviewApiError ? error.code : null, error })
      setPhase({
        kind: 'error',
        message: describeError(error),
        viewer: false,
        ...(error instanceof PreviewApiError ? { code: error.code, roots: error.roots } : {}),
      })
    })

    return () => {
      live = false
      controller.abort()
      clearWatchdog()
      if (issuedToken && deliveredRef.current !== issuedToken) revokeSession(issuedToken)
    }
  }, [address, attempt, suppliedContent, sessionId])

  useEffect(() => {
    const onMessage = (event: MessageEvent): void => {
      const frame = frameRef.current
      const message = readViewerMessage(event, frame)
      if (!message) return
      const currentAddress = addressRef.current

      switch (message.type) {
        case 'VIEWER_READY':
          if (timingRef.current) {
            timingRef.current.marks.ready = roundMs(nowMs() - timingRef.current.started)
            if (message.timing) timingRef.current.viewer = message.timing
          }
          deliverCurrent()
          break
        case 'VIEWER_RENDERED': {
          const timing = timingRef.current
          if (timing) {
            timing.marks.rendered = roundMs(nowMs() - timing.started)
            if (message.timing) timing.viewer = message.timing
          }
          reportTiming(currentAddress, timing)
          timingRef.current = null
          const current = phaseRef.current
          if (current.kind !== 'showing') break
          if (message.documentKey && message.documentKey !== current.doc.path) {
            // An older document finished after the current one was handed
            // over: make sure the current one is what stays on screen.
            deliveredRef.current = ''
            deliverRef.current(current.doc)
            break
          }
          clearWatchdog()
          paintedRef.current = true
          if (supersededTokenRef.current) {
            revokeSession(supersededTokenRef.current)
            supersededTokenRef.current = undefined
          }
          setPhase({ kind: 'showing', doc: current.doc, rendered: true })
          settleFrame(frame)
          report('client.frameRendered', {
            address: currentAddress,
            sessionId: sessionId ?? null,
            ms: timing ? roundMs(nowMs() - timing.started) : null,
            frame: frameFacts(frame),
          })
          break
        }
        case 'EXPORT_RESULT':
          break
        case 'VIEWER_SCROLL_LINE_CHANGED':
          if (Number.isFinite(message.line) && message.line > 0) {
            scrollMemory.set(currentAddress, message.line)
          }
          break
        case 'WORKSPACE_NAVIGATE': {
          const next = formatFileAddress(currentAddress, message.path)
          if (next) openResourceRef.current(next)
          break
        }
        case 'OPEN_URL':
          window.open(message.url, '_blank', 'noopener,noreferrer')
          break
        case 'VIEWER_ERROR':
          clearWatchdog()
          report('client.frame', { address: currentAddress, sessionId: sessionId ?? null, kind: 'viewer-error', message: message.message || 'the viewer failed to render', frame: frameFacts(frame) })
          setPhase({ kind: 'error', message: message.message || 'the viewer failed to render', viewer: true })
          break
        default:
          break
      }
    }

    window.addEventListener('message', onMessage)
    return () => {
      window.removeEventListener('message', onMessage)
    }
  }, [sessionId])

  // The current token goes with the component; superseded ones already did.
  useEffect(
    () => () => {
      if (currentTokenRef.current) revokeSession(currentTokenRef.current)
      currentTokenRef.current = undefined
    },
    [],
  )

  // Theme follows the host surface; the viewer applies it without a reload.
  useEffect(
    () => subscribeAppearance((dark) => {
      void resolveThemeId(dark)
        .then((themeId) => {
          if (themeId) postToViewer(frameRef.current, { type: 'SYNC_HOST_UI', themeId })
        })
        .catch(() => {
          // A theme probe failing must never break the preview.
        })
    }),
    [],
  )

  const showing = phase.kind === 'showing' ? phase : undefined
  const session = showing?.doc.session
  const bar = toolbar?.({ session, waiting: phase.kind === 'loading' || (showing !== undefined && !showing.rendered) }) ?? null

  if (phase.kind === 'idle' || phase.kind === 'loading') {
    return (
      <div className="dm-pane">
        {bar}
        <LoadingPane label={t('viewer.loading')} />
      </div>
    )
  }

  if (phase.kind === 'error') {
    const message = describeFailure(t, phase)
    // A frame that failed to boot gets a new one with the same document; a
    // file the host refused is asked for again.
    const canRetry = onRetry !== undefined || (phase.viewer && lastDocRef.current !== undefined)
    const retry = (): void => {
      const doc = lastDocRef.current
      if (phase.viewer && doc) {
        report('client.frameRestart', { address: doc.address, sessionId: sessionId ?? null })
        deliveredRef.current = ''
        paintedRef.current = false
        timingRef.current = { started: nowMs(), marks: {} }
        armWatchdog(doc.address)
        setPhase({ kind: 'showing', doc, rendered: false })
        setFrameKey((key) => key + 1)
        return
      }
      onRetry?.()
    }
    return (
      <div className="dm-pane">
        {bar}
        {canRetry ? <ErrorPane message={message} retryLabel={t('viewer.retry')} onRetry={retry} /> : <LoadingPane label={message} />}
      </div>
    )
  }

  // The frame mounts with the first document's token and stays. Later
  // documents arrive through `OPEN_DOCUMENT` (with their own token).
  if (frameSrcRef.current?.key !== frameKey) {
    frameSrcRef.current = {
      key: frameKey,
      src: `${VIEWER_PREFIX}/${assetVersion}/index.html?token=${encodeURIComponent(phase.doc.token)}&theme=${encodeURIComponent(phase.doc.themeId)}`,
    }
  }
  const firstPaint = !phase.rendered && !paintedRef.current
  return (
    <div className="dm-pane">
      {bar}
      <iframe
        key={frameKey}
        ref={frameRef}
        className="dm-frame"
        title={phase.doc.filename}
        src={frameSrcRef.current.src}
        onLoad={() => {
          const timing = timingRef.current
          if (timing) timing.marks.iframeLoad = roundMs(nowMs() - timing.started)
          // A load event means a fresh document in the frame: whatever was
          // handed to the previous one has to be handed over again.
          deliveredRef.current = ''
          deliverCurrent()
        }}
      />
      {firstPaint && (
        <div className="dm-overlay">
          <LoadingPane label={t('viewer.loading')} />
        </div>
      )}
    </div>
  )
}
