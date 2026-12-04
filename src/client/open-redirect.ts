/**
 * One file open, one viewer — and the "文档" view comes forward on its own.
 *
 * With `surface: conversation`, a document that this plugin claims should
 * show up in the conversation's "文档" view and nowhere else: no tab in the
 * right column, no column expanding, no chip flashing before a tab closes
 * again. The right column has no "before a tab exists" hook, so this module
 * wraps the two navigation methods every open funnels through (`openResource`,
 * `openResourceIn`; `tab.actions.openResource` calls the latter on the same
 * service instance) and answers the open itself when the view is the
 * destination. Everything else goes to the original method untouched.
 *
 * Bringing the view forward: DSH gives a plugin no API to select a view, so
 * the chip is pressed the way the user would press it (`view-switch`). When
 * the view is already on screen nothing needs pressing; when its chip cannot
 * be found (blank session, chip in the More menu) the open is not answered
 * and the right column takes it as before — never a document that vanishes.
 *
 * The redirect only fires when this plugin would have opened the file anyway
 * (it is the host's first candidate, or the caller named its kind) and never
 * for a document the user asked to see in the right column.
 *
 * If the service instance cannot be wrapped, nothing happens here and the
 * tab-side hand-off (`preview-tab`) remains the only path.
 *
 * @module dsh-plugin-zn-documd/client/open-redirect
 */

import type { Context } from '@deepseek-ai/cordis'
import { VIEWER_KIND } from '../shared/contract'
import {
  consumeSidebarOpen,
  isConversationViewActive,
  isSidebarPinned,
  publishDocument,
  retainSidebarPins,
} from './conversation-store'
import { LOCALE_NAMESPACE } from './locales'
import type { SettingsController } from './settings'
import { report } from './telemetry'
import { selectConversationView } from './view-switch'

/** The options of an open that matter here. */
export interface OpenOptions {
  /** A type named by the caller; naming it is the decision. */
  readonly kind?: string
  /** An explicit host (`float` is a floating panel, never the view). */
  readonly destination?: string
}

/** What decides a redirect. */
export interface RedirectInput {
  /** The configured render location. */
  readonly surface: string
  /** Whether the "文档" view is on screen for the session. */
  readonly viewActive: boolean
  /**
   * Whether the view could be brought forward: its chip is on screen (or the
   * view is already active). `false` when the session is not the one shown.
   */
  readonly switchable: boolean
  /** Whether the document was asked for in the right column. */
  readonly requestedSidebar: boolean
  /** Kind of the host's first candidate for the address, when it was ranked. */
  readonly winner: string | undefined
  /** `options.kind` of the call. */
  readonly requestedKind: string | undefined
  /** `options.destination` of the call. */
  readonly destination: string | undefined
}

/**
 * Decide whether an open should be answered by the conversation view.
 *
 * @param input - the facts of the open.
 * @returns whether the view takes the document.
 */
export function shouldRedirectToView(input: RedirectInput): boolean {
  if (input.surface !== 'conversation') return false
  if (input.requestedSidebar) return false
  if (input.destination === 'float') return false
  const ours = input.requestedKind !== undefined ? input.requestedKind === VIEWER_KIND : input.winner === VIEWER_KIND
  if (!ours) return false
  return input.viewActive || input.switchable
}

/** The part of the right column's service that opens resources (structural). */
interface Navigable {
  openResource(address: string, options?: OpenOptions): void
  openResourceIn?(sessionId: string, address: string, options?: OpenOptions): void
  mounted?: { getSnapshot(): string | undefined }
}

/** What the redirect needs from the plan. */
export interface OpenRedirectHooks {
  /** Close the session's sidebar tabs of this plugin that show the same document. */
  readonly dismissMirrorsOf: (sessionId: string, address: string) => void
}

/** How the redirect may reach the page (structural, for tests). */
export interface RedirectEnvironment {
  /** The document the view chips live in; `undefined` without a DOM. */
  readonly document?: ViewTabsRootLike | undefined
}

interface ViewTabsRootLike {
  querySelectorAll(selector: string): ArrayLike<{
    readonly textContent: string | null
    getAttribute(name: string): string | null
    click(): void
  }>
}

interface Wrapped {
  readonly name: 'openResource' | 'openResourceIn'
  readonly original: unknown
  readonly wasOwn: boolean
  readonly wrapper: (...args: unknown[]) => unknown
}

/**
 * Wrap the right column's open methods for as long as the returned disposer
 * is not called.
 *
 * @param ctx - client root context (`sidebarRight`, `sidebarRightTabs`, `locale`).
 * @param settings - the settings model `surface` is read from.
 * @param hooks - plan-owned cleanup.
 * @param environment - the page; defaults to the global `document` when there is one.
 * @returns a disposer that restores the original methods.
 */
export function installOpenRedirect(
  ctx: Context,
  settings: SettingsController,
  hooks: OpenRedirectHooks,
  environment: RedirectEnvironment = { document: typeof document === 'undefined' ? undefined : document },
): () => void {
  // `ctx.sidebarRight` is cordis' traceable proxy around the service. It
  // forwards `defineProperty` and `delete` to the instance itself, and every
  // other reader (plugins, the tab domain, the host's own components) reads
  // the instance through that same proxy — so one own property is seen by all.
  const service = ctx.sidebarRight as unknown as Navigable
  const viewLabel = ctx.locale.bind(LOCALE_NAMESPACE)('view.title')

  /** A "在右侧栏打开" pin lasts as long as the tab it was asked for. */
  const prunePins = (): void => {
    try {
      const tabs = (ctx.sidebarRight as { openTabs?: { getSnapshot(): unknown } }).openTabs?.getSnapshot()
      if (!Array.isArray(tabs)) return
      retainSidebarPins(tabs.filter((tab) => tab?.kind === VIEWER_KIND).map((tab) => String(tab.contentId)))
    } catch {
      // The inventory is optional; an unreadable one keeps the pins as they are.
    }
  }

  const intercept = (sessionId: unknown, address: unknown, options: OpenOptions | undefined): boolean => {
    if (typeof sessionId !== 'string' || sessionId === '' || typeof address !== 'string') {
      report('client.open', { address: String(address), reason: 'no session on screen', answered: false })
      return false
    }
    prunePins()
    let winner: string | undefined
    if (options?.kind === undefined) {
      try {
        winner = ctx.sidebarRightTabs.candidates(address)[0]?.kind
      } catch {
        // An address the registry cannot rank is not ours to answer.
        winner = undefined
      }
    }
    const surface = settings.getSnapshot().values.surface
    const viewActive = isConversationViewActive(sessionId)
    // The view can only be brought forward in the session that is on screen:
    // its header is the one carrying the chips.
    const switchable = sessionId === service.mounted?.getSnapshot()
    const redirect = shouldRedirectToView({
      surface,
      viewActive,
      switchable,
      requestedSidebar: isSidebarPinned(address),
      winner,
      requestedKind: options?.kind,
      destination: options?.destination,
    })
    const facts = {
      sessionId,
      address,
      kind: options?.kind ?? null,
      winner: winner ?? null,
      surface,
      viewActive,
    }
    if (!redirect) {
      report('client.open', { ...facts, answered: false })
      return false
    }
    // Checked only now: the request is one-shot, and an open that goes to the
    // right column must leave it for the tab to read.
    if (consumeSidebarOpen(address)) {
      report('client.open', { ...facts, answered: false, reason: 'asked for the right column' })
      return false
    }
    let switched: string | null = null
    if (!viewActive) {
      switched = selectConversationView(environment.document, viewLabel)
      if (switched === 'unavailable') {
        // No chip to press: the right column takes this one (the tab shows
        // the hint that says how to get the view).
        report('client.open', { ...facts, answered: false, reason: 'view chip not on screen' })
        return false
      }
    }
    report('client.open', { ...facts, answered: true, switched })
    publishDocument(sessionId, address)
    // When the view is already showing, its mirror tabs go now; when it is
    // about to mount, the view dismisses them itself once it is on screen.
    if (viewActive) hooks.dismissMirrorsOf(sessionId, address)
    return true
  }

  const wrapped: Wrapped[] = []
  // A caller that kept a wrapper past the dispose still reaches the host.
  let active = true
  const wrap = (name: 'openResource' | 'openResourceIn'): void => {
    const original = (service as unknown as Record<string, unknown>)[name]
    if (typeof original !== 'function') return
    const wasOwn = Object.prototype.hasOwnProperty.call(service, name)
    const wrapper = function (this: unknown, ...args: unknown[]): unknown {
      if (active && intercept(...split(service, name, args))) return undefined
      // The receiver is the host's own `this` (a cordis shadow when called
      // through the proxy, the instance when called from inside the service).
      return Reflect.apply(original, this ?? service, args)
    }
    Object.defineProperty(service, name, { value: wrapper, writable: true, configurable: true })
    wrapped.push({ name, original, wasOwn, wrapper })
  }

  try {
    wrap('openResourceIn')
    wrap('openResource')
  } catch {
    // A sealed service: put back whatever was wrapped and leave the tab
    // hand-off as the only path.
    active = false
    restore(service, wrapped)
    return () => {}
  }
  if (wrapped.length === 0) return () => {}

  return () => {
    active = false
    restore(service, wrapped)
  }
}

/**
 * The arguments of one navigation call, by method: `openResource(address,
 * options)` reads the session from the on-screen session; `openResourceIn(sessionId,
 * address, options)` receives it.
 */
function split(
  service: Navigable,
  name: Wrapped['name'],
  args: readonly unknown[],
): [sessionId: unknown, address: unknown, OpenOptions | undefined] {
  const [first, second, third] = args
  const options = (name === 'openResource' ? second : third) as OpenOptions | undefined
  return name === 'openResource' ? [service.mounted?.getSnapshot(), first, options] : [first, second, options]
}

function restore(service: Navigable, wrapped: readonly Wrapped[]): void {
  const target = service as unknown as Record<string, unknown>
  for (const { name, original, wasOwn, wrapper } of [...wrapped].reverse()) {
    try {
      if (target[name] !== wrapper) continue
      if (wasOwn) {
        Object.defineProperty(service, name, { value: original, writable: true, configurable: true })
      } else {
        delete target[name]
      }
    } catch {
      // Restoring is best-effort: a method that cannot be put back stays
      // wrapped, and the wrapper still forwards everything.
    }
  }
}
