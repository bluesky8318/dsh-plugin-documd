/**
 * Which tab types, slot bodies and entry points the browser half registers.
 *
 * Everything is derived from the plan below. The plan is re-run when the
 * settings change `mode` or `priority` (the host cannot re-rank a registered
 * type, so a switch disposes the plan and registers the next one). The
 * conversation view is registered separately from the plan, because it follows
 * `surface` alone and must appear and disappear on its own.
 *
 * Entry points of the plugin, by mode:
 *
 * - tab types in the right column: `auto` claims at `priority`; `manual`
 *   registers the viewer at `fallback` only, so naming its kind still opens it
 *   (the file-tree action, the view's "open in the sidebar") without taking
 *   over file clicks.
 * - `documentPreviews`: docu.md as one renderer in dsh's own document tab.
 * - a file-tree action in dsh-better-sidebar ("用 docu.md 阅读"), when that
 *   plugin is installed.
 * - `conversation.view` entry "文档" (every mode but `off`, and only with
 *   `surface: conversation`): the session-area surface. Documents opened with
 *   this plugin are mirrored into it. A file this plugin claims that is opened
 *   while the view is showing never reaches the right column at all
 *   (`open-redirect` answers the open before a tab exists); should a tab of
 *   this plugin still appear then, it hands the document to the view and
 *   closes (`preview-tab`). One open, one viewer.
 *
 * @module dsh-plugin-zn-documd/client/registration
 */

import type { Context } from '@deepseek-ai/cordis'
import type {} from '@deepseek-ai/dsh-client-ui-renderer/client'
import type {} from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import type { SidebarRightTabDefinition, TabId } from '@deepseek-ai/dsh-client-ui-sidebar-right/client'
import type {} from '@deepseek-ai/dsh-client-ui-slots'
import {
  CONVERSATION_VIEW_ID,
  DOCUMENT_BODY_ID,
  NATIVE_KIND,
  NATIVE_TAB_ID,
  OWN_KINDS,
  PLUGIN_ID,
  UNSUPPORTED_KIND,
  UNSUPPORTED_TAB_ID,
  VIEWER_KIND,
  VIEWER_TAB_ID,
  basenameOf,
  classifyPath,
  fileAddressForPath,
  parseFileAddress,
  patternsForCategory,
  renderableExtensions,
  type PreviewCategory,
  type PriorityBand,
} from '../shared/contract'
import { isSidebarPinned, retainSidebarPins } from './conversation-store'
import { ConversationDocView } from './conversation-view'
import { setDocumentActions } from './document-bridge'
import { LOCALE_NAMESPACE } from './locales'
import { NativeTab } from './native-tab'
import { installOpenRedirect } from './open-redirect'
import type { PreviewOptions } from './options'
import {
  DocumdDocumentBody,
  PreviewTab,
  type AlternativeViewer,
  type PreviewTabInjected,
} from './preview-tab'
import { SettingsCard } from './settings-card'
import type { SettingsValues } from './settings'
import type { SettingsController } from './settings'
import { report } from './telemetry'
import { UnsupportedTab } from './unsupported-tab'

/** Tab kind of the right column's own guide page (`GUIDE_KIND` in the host). */
const GUIDE_KIND = 'guide'

/** Display order of the conversation view entry, after Chat and before zn's terminal (35). */
const CONVERSATION_VIEW_ORDER = 30

/** Id of the file-tree action this plugin registers in dsh-better-sidebar. */
export const FILE_ACTION_ID = `${PLUGIN_ID}:read`

/** What a registration plan does. Pure, so it is unit-tested. */
export interface RegistrationPlan {
  /** Band the markdown/code/diagram claim registers at, or `false`. */
  readonly viewer: PriorityBand | false
  /** Band the PDF/image claim registers at, or `false`. */
  readonly native: PriorityBand | false
  /** Band the "install a viewer" card registers at, or `false`. */
  readonly unsupported: PriorityBand | false
  /** Offer the viewer inside dsh's own document preview (`打开方式`). */
  readonly documentPreviews: boolean
  /** Register the file-tree action of dsh-better-sidebar, when installed. */
  readonly fileAction: boolean
}

const NOTHING: RegistrationPlan = {
  viewer: false,
  native: false,
  unsupported: false,
  documentPreviews: false,
  fileAction: false,
}

/**
 * Whether the "文档" conversation view is registered: only while documents are
 * set to render there, so it never takes a place in the conversation header
 * for someone who opens everything in the right column.
 *
 * @param values - the settings that decide it.
 * @returns whether the view should exist.
 */
export function wantsConversationView(values: Pick<SettingsValues, 'mode' | 'surface'>): boolean {
  return values.mode !== 'off' && values.surface === 'conversation'
}

/**
 * Decide what to register.
 *
 * - `off` registers nothing.
 * - `auto` claims markdown/code/diagram and PDF/images at `priority`; the
 *   "install a viewer" card is demoted from `extension` to `builtin` (see
 *   `bandForCategory`).
 * - `manual` (default) claims nothing on its own: the viewer type registers at
 *   `fallback` — the official text tab's catch-all is the same band, so the
 *   plugin never wins a plain file click — and is reached through the
 *   conversation view, the file-tree action and the `打开方式` list, all of
 *   which name its kind. The unsupported card stays at `builtin` to beat the
 *   official text dump for office files.
 *
 * @param options - validated host options.
 * @returns the plan.
 */
export function planRegistrations(options: Pick<PreviewOptions, 'mode' | 'priority'>): RegistrationPlan {
  if (options.mode === 'off') return NOTHING
  if (options.mode === 'auto') {
    return {
      viewer: options.priority,
      native: options.priority,
      unsupported: bandForCategory(options.priority, 'unsupported'),
      documentPreviews: true,
      fileAction: true,
    }
  }
  return {
    viewer: 'fallback',
    native: false,
    unsupported: 'builtin',
    documentPreviews: true,
    fileAction: true,
  }
}

/**
 * Band for one category's claim, given the plan's band.
 *
 * The "install a viewer" card must never outrank another extension's real
 * viewer: dsh ranks `extension` above `builtin`, so at `extension` the card
 * would steal formats it cannot render (`.zip`, `.mp3`, …) from editors like
 * dsh-better-sidebar's. Demoting it to `builtin` keeps exactly its original
 * behavior — beat the official text fallback, yield to every extension-band
 * claim — regardless of the configured `priority`.
 *
 * @param priority - the configured band.
 * @param category - the category whose band is needed.
 * @returns the band the definition should register at.
 */
export function bandForCategory(priority: PriorityBand, category: PreviewCategory): PriorityBand {
  if (category !== 'unsupported') return priority
  return priority === 'extension' ? 'builtin' : priority
}

function definitionFor(
  category: PreviewCategory,
  id: string,
  kind: string,
  priority: PriorityBand,
): SidebarRightTabDefinition {
  return {
    id,
    kind,
    // One tab per address: the registry already keys tabs by content id.
    multiple: true,
    patterns: patternsForCategory(category),
    priority,
    title: (address: string) => basenameOf(address),
    canOpen: (address: string) => {
      const parsed = parseFileAddress(address)
      return parsed !== undefined && classifyPath(parsed.path) === category
    },
  }
}

/** The part of dsh-better-sidebar's service this plugin uses (structural, so the plugin stays an optional peer). */
interface BetterSidebarFileAction {
  readonly id: string
  readonly label: string | (() => string)
  readonly when?: (row: { path: string; isDir: boolean }) => boolean
  readonly run: (context: {
    path: string
    isDir: boolean
    sessionId?: string
    fail: (message: string) => void
  }) => void | Promise<void>
}

interface BetterSidebarLike {
  registerFileAction(descriptor: BetterSidebarFileAction): () => void
}

/** Shape of one open tab as the right column inventories it. */
interface OpenTab {
  readonly sessionId: string
  readonly tabId: string
  readonly kind: string
  /** For resource tabs this is the address. */
  readonly contentId: string
}

/** Everything the bodies and the view need from the host, built once per plugin. */
export interface ViewerActions extends PreviewTabInjected {
  /** Other registered types that can open the address, excluding this plugin. */
  readonly alternatives: (address: string) => readonly AlternativeViewer[]
  /** Close the session's docu.md tabs showing the address, unless asked for in the sidebar. */
  readonly dismissMirrorsOf: (sessionId: string, address: string) => void
}

/**
 * Build the navigation helpers the bodies and the conversation view share.
 *
 * They do not depend on the plan, so every plan (and the view) hands the same
 * object to its components; settings are read live through `settings`.
 *
 * @param ctx - client root context.
 * @param settings - the settings model the bodies read `surface` from.
 * @param options - validated host options (asset version).
 * @returns the shared helpers.
 */
export function createViewerActions(ctx: Context, settings: SettingsController, options: PreviewOptions): ViewerActions {
  // Another plugin's tab type may throw on an address it did not expect;
  // one broken candidate must not blank the document that lists it.
  const alternatives = (address: string): AlternativeViewer[] => {
    let candidates
    try {
      candidates = ctx.sidebarRightTabs.candidates(address)
    } catch (error) {
      report('client.candidatesError', { address, error })
      return []
    }
    const listed: AlternativeViewer[] = []
    for (const candidate of candidates) {
      if (OWN_KINDS.includes(candidate.kind)) continue
      try {
        listed.push({ kind: candidate.kind, title: candidate.title(address), ...(candidate.id ? { id: candidate.id } : {}) })
      } catch (error) {
        report('client.candidateTitleError', { address, kind: candidate.kind, error })
      }
    }
    return listed
  }

  const openWithKind = (address: string, kind: string, tabId?: string): void => {
    ctx.sidebarRight.openResource(address, {
      kind,
      ...(tabId ? { replaceTab: tabId as TabId } : {}),
    })
  }

  /**
   * Close tabs whose documents moved to the conversation view.
   *
   * Opening them expanded the column (dsh never opens hidden content); when
   * nothing else is open there, collapse it again first so the layout returns
   * to what the user had, then drop the tabs. Other tabs keep the column open.
   */
  const dismissTabs = (sessionId: string, tabIds: readonly string[]): void => {
    if (tabIds.length === 0) return
    const others = (ctx.sidebarRight.openTabs.getSnapshot() as readonly OpenTab[])
      .filter((tab) => tab.sessionId === sessionId && !tabIds.includes(tab.tabId) && tab.kind !== GUIDE_KIND)
    try {
      if (others.length === 0) ctx.sidebarRight.hide(tabIds[0] as TabId)
      for (const tabId of tabIds) ctx.sidebarRight.close(tabId as TabId)
    } catch {
      // A tab may already be gone (closed by the user in the same tick).
    }
  }

  /**
   * Close the session's docu.md tabs that only mirror what the conversation
   * view shows, keeping the ones asked for explicitly ("在右侧栏打开").
   * Runs when the view comes on screen with `surface: conversation`.
   */
  const dismissMirrored = (sessionId: string): void => {
    const tabs = (ctx.sidebarRight.openTabs.getSnapshot() as readonly OpenTab[])
      .filter((tab) => tab.sessionId === sessionId && tab.kind === VIEWER_KIND)
    retainSidebarPins(tabs.map((tab) => tab.contentId))
    dismissTabs(sessionId, tabs.filter((tab) => !isSidebarPinned(tab.contentId)).map((tab) => tab.tabId))
  }

  /**
   * Close the session's docu.md tabs that show exactly this document, so the
   * view is the only place it is rendered. A document asked for in the right
   * column ("在右侧栏打开") keeps its tab.
   */
  const dismissMirrorsOf = (sessionId: string, address: string): void => {
    if (isSidebarPinned(address)) return
    const mirrors = (ctx.sidebarRight.openTabs.getSnapshot() as readonly OpenTab[])
      .filter((tab) => tab.sessionId === sessionId && tab.kind === VIEWER_KIND && tab.contentId === address)
    dismissTabs(sessionId, mirrors.map((tab) => tab.tabId))
  }

  const actions: ViewerActions = {
    // In-tab links land in the right column through the same controller the
    // conversation's file links use.
    openResource: (address: string) => {
      ctx.sidebarRight.openResource(address)
    },
    alternatives,
    openWithKind,
    dismissMirrorsOf,
    assetVersion: options.assetVersion,
    settings,
    dismissTab: (sessionId: string, tabId: string) => dismissTabs(sessionId, [tabId]),
    dismissMirrored,
  }
  setDocumentActions(actions)
  return actions
}

/**
 * Register the planned types, bodies and entry points (everything but the
 * conversation view).
 *
 * @param ctx - client root context.
 * @param options - validated host options.
 * @param actions - the shared navigation helpers.
 * @returns a disposer that tears the whole plan down (before the next one).
 */
export function registerCore(ctx: Context, options: PreviewOptions, actions: ViewerActions): () => void {
  const plan = planRegistrations(options)
  const t = ctx.locale.bind(LOCALE_NAMESPACE)
  const disposers: (() => unknown)[] = []
  // Each registration stands alone: a taken id or a missing service is
  // reported and skipped, so the other entry points keep working.
  const add = (register: () => unknown, label: string): void => {
    try {
      disposers.push(ctx.effect(register as () => () => void, label))
      report('client.registered', { label })
    } catch (error) {
      report('client.registerError', { label, error })
    }
  }
  const injected: PreviewTabInjected = actions
  const { alternatives, openWithKind } = actions

  const definitions: SidebarRightTabDefinition[] = []
  if (plan.viewer) definitions.push(definitionFor('viewer', VIEWER_TAB_ID, VIEWER_KIND, plan.viewer))
  if (plan.native) definitions.push(definitionFor('native', NATIVE_TAB_ID, NATIVE_KIND, plan.native))
  if (plan.unsupported) {
    definitions.push(definitionFor('unsupported', UNSUPPORTED_TAB_ID, UNSUPPORTED_KIND, plan.unsupported))
  }
  for (const definition of definitions) {
    add(() => ctx.sidebarRightTabs.register(definition), `${PLUGIN_ID}: ${definition.kind} tab type`)
  }

  if (plan.viewer) {
    add(
      () => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
        name: 'sidebar.right.pane.tab',
        key: VIEWER_TAB_ID,
        locale: LOCALE_NAMESPACE,
        inject: () => injected,
      }, PreviewTab)),
      `${PLUGIN_ID}: viewer body`,
    )
    // While the "文档" view is showing, a file this plugin claims goes there
    // directly: the right column is never asked to open a tab for it.
    add(
      () => installOpenRedirect(ctx, actions.settings, { dismissMirrorsOf: actions.dismissMirrorsOf }),
      `${PLUGIN_ID}: open redirect`,
    )
  }

  if (plan.native) {
    add(
      () => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
        name: 'sidebar.right.pane.tab',
        key: NATIVE_TAB_ID,
        locale: LOCALE_NAMESPACE,
      }, NativeTab)),
      `${PLUGIN_ID}: native body`,
    )
  }

  if (plan.unsupported) {
    add(
      () => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
        name: 'sidebar.right.pane.tab',
        key: UNSUPPORTED_TAB_ID,
        locale: LOCALE_NAMESPACE,
        inject: () => ({
          // Extension point for dsh-docx / dsh-pptx / dsh-opensheet-sidebar:
          // any other type that claims this address is offered as a button.
          alternatives,
          openWithKind,
        }),
      }, UnsupportedTab)),
      `${PLUGIN_ID}: unsupported body`,
    )
  }

  if (plan.documentPreviews) {
    // `builtin` keeps the product's own renderer first; this viewer shows up as
    // an alternative in the tab's `打开方式` list instead of taking over.
    add(
      () => ctx.documentPreviews.register({
        id: DOCUMENT_BODY_ID,
        extensions: renderableExtensions(),
        priority: 'builtin',
        // This chooser names the rendering engine, not the package display title.
        title: () => 'docu.md',
        loading: 'text-pages',
        wrap: false,
      }),
      `${PLUGIN_ID}: document preview`,
    )
    add(
      () => ctx.slots.inject('sidebar.right.tab.document', () => ctx.slots.register({
        name: 'sidebar.right.tab.document',
        key: DOCUMENT_BODY_ID,
        locale: LOCALE_NAMESPACE,
      }, DocumdDocumentBody)),
      `${PLUGIN_ID}: document body`,
    )
  }

  if (plan.fileAction) {
    // Optional peer: dsh-better-sidebar's file tree. Naming the kind opens this
    // plugin's own tab whatever the band, so the action works in every mode.
    const betterSidebar = ctx.reflect.get('betterSidebar', false) as BetterSidebarLike | undefined
    if (betterSidebar && typeof betterSidebar.registerFileAction === 'function') {
      add(
        () => betterSidebar.registerFileAction({
          id: FILE_ACTION_ID,
          label: () => t('action.read'),
          when: (row) => !row.isDir && classifyPath(row.path) === 'viewer',
          run: ({ path, sessionId, fail }) => {
            try {
              // The row's session authorizes the read; its address carries it.
              const address = fileAddressForPath(sessionId ?? '', path)
              if (parseFileAddress(address) === undefined) throw new Error(path)
              report('client.fileAction', { path, sessionId: sessionId ?? null, address })
              ctx.sidebarRight.openResource(address, { kind: VIEWER_KIND })
            } catch (error) {
              report('client.fileActionError', { path, sessionId: sessionId ?? null, error })
              fail(t('action.failed', { message: error instanceof Error ? error.message : String(error) }))
            }
          },
        }),
        `${PLUGIN_ID}: file-tree action`,
      )
    }
  }

  return () => {
    for (const dispose of disposers.reverse()) {
      try {
        void dispose()
      } catch {
        // A plan teardown must survive one stubborn registration.
      }
    }
  }
}

/**
 * Register the "文档" conversation view (or rather: hand its registration to
 * the host, which lists it beside Chat). Dispose to take the chip away again;
 * the host re-reads the view list live.
 *
 * @param ctx - client root context.
 * @param actions - the shared navigation helpers.
 * @returns a disposer that unregisters the view.
 */
export function registerConversationView(ctx: Context, actions: ViewerActions): () => void {
  // The view label is read on every header render, so it follows locale switches.
  const t = ctx.locale.bind(LOCALE_NAMESPACE)
  return ctx.effect(
    () => ctx.slots.inject('conversation.view', () => ctx.slots.register({
      name: 'conversation.view',
      id: CONVERSATION_VIEW_ID,
      order: CONVERSATION_VIEW_ORDER,
      label: () => t('view.title'),
      locale: LOCALE_NAMESPACE,
      inject: () => actions,
    }, ConversationDocView)),
    `${PLUGIN_ID}: conversation view`,
  ) as () => void
}

/**
 * Register the plugin's configuration card (once; independent of the plan).
 * @param ctx - client root context.
 * @param settings - the settings model the card edits through.
 */
export function registerSettingsCard(ctx: Context, settings: SettingsController): void {
  ctx.effect(
    () => ctx.slots.inject('plugins.bundle.config', () => ctx.slots.register({
      name: 'plugins.bundle.config',
      key: PLUGIN_ID,
      locale: LOCALE_NAMESPACE,
      inject: () => settings.inject(),
    }, SettingsCard)),
    `${PLUGIN_ID}: settings card`,
  )
}
