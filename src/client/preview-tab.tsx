/**
 * The docu.md tab body: `sidebar.right.pane.tab` under the viewer kind.
 *
 * Rendering itself lives in `document-frame`; this component owns what is
 * specific to the right column — the "打开方式" switch, the "渲染位置"
 * toggle, and the relation to the conversation view:
 *
 *   - surface = conversation + the view is showing for this session
 *     → publish the address and close this tab, so the document is not
 *       rendered twice and the column springs back to how it was. (An open
 *       that went through the right column's navigation never gets this far:
 *       `open-redirect` answers it before a tab exists. This is the path for
 *       a tab that was restored, revealed, or opened by a caller the redirect
 *       does not see.);
 *   - surface = conversation + another view is showing
 *     → render here as usual, with a one-line hint above the document;
 *   - surface = sidebar → render here as usual (no view exists to mirror to).
 *
 * The tab's session also authorizes the file read: it travels with every
 * token request, so the host checks the file against that session's workspace
 * instead of the deployment default.
 *
 * @module dsh-plugin-zn-documd/client/preview-tab
 */

import type { ReactElement } from 'react'
import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type {
  InjectFace,
  PropsLocale,
  PropsRuntime,
} from '@deepseek-ai/dsh-client-ui-slots'
import type {
  DocumentContent,
  DocumentPreviewProps,
} from '@deepseek-ai/dsh-client-ui-sidebar-documentpreview/client'
import {
  consumeSidebarOpen,
  isConversationViewActive,
  isSidebarPinned,
  publishDocument,
} from './conversation-store'
import { DocumdBoundary } from './boundary'
import { DocumentFrame } from './document-frame'
import { getDocumentActions } from './document-bridge'
import { LOCALE_NAMESPACE } from './locales'
import { clearChoice, readChoice, shouldReopenWith } from './preferences'
import type { SettingsController } from './settings'
import { SurfaceToggle } from './settings-card'
import { ViewerSwitcher } from './viewer-switcher'
import { report } from './telemetry'

/** One other type that can render the same address. */
export interface AlternativeViewer {
  readonly kind: string
  readonly title: string
  /** Host definition id, shown when two viewers share a title. */
  readonly id?: string
}

/** The host-navigation and switching helpers the registration injects. */
export interface PreviewTabInjected {
  /**
   * Open another `dsh-resource://file/…` address in the right column.
   * @param address - the address a rendered link resolved to.
   */
  readonly openResource: (address: string) => void
  /** Other registered types that `canOpen` the address, excluding this plugin. */
  readonly alternatives: (address: string) => readonly AlternativeViewer[]
  /**
   * Reopen the address as another type, optionally replacing one tab.
   * @param address - the file address.
   * @param kind - the chosen type.
   * @param tabId - the tab to replace.
   */
  readonly openWithKind: (address: string, kind: string, tabId?: string) => void
  /** Version segment the viewer bundle is served under (`immutable` cache). */
  readonly assetVersion: string
  /** The plugin settings, read live (the render location can change while a tab is open). */
  readonly settings: SettingsController
  /**
   * Close the session's tabs of this plugin that show `address`, after that
   * document moved to the conversation view.
   * @param sessionId - the session the tabs belong to.
   * @param address - the document that moved.
   */
  readonly dismissMirrorsOf: (sessionId: string, address: string) => void
  /**
   * Close a tab of one session after its document moved to the conversation
   * view, collapsing the column first when nothing else was open in it.
   * @param sessionId - the session the tab belongs to.
   * @param tabId - the tab to close.
   */
  readonly dismissTab: (sessionId: string, tabId: string) => void
  /**
   * Close the session's docu.md tabs that only mirror the conversation view.
   * @param sessionId - the session whose tabs to settle.
   */
  readonly dismissMirrored: (sessionId: string) => void
}

/** Extra props used when the same body runs inside dsh's document tab. */
export interface PreviewTabExtras {
  /** Text the owner already read, so the body does not read it twice. */
  readonly suppliedContent?: string
  /** Address override for slots whose `navigation` is not the file address. */
  readonly addressOverride?: string
  /** Hide the in-tab switch (dsh's own toolbar already offers one there). */
  readonly showSwitcher?: boolean
}

/** Composed props of the viewer body. */
export type PreviewTabProps =
  & PropsRuntime<'sidebar.right.pane.tab'>
  & InjectFace<PreviewTabInjected>
  & PropsLocale<typeof LOCALE_NAMESPACE>
  & PreviewTabExtras

/**
 * Whether this body hands its document to the conversation view.
 *
 * `pending` lasts the one render before the effect has looked at the view; the
 * frame is not mounted meanwhile, so a hand-off never flashes the sidebar.
 */
type Handoff = 'sidebar' | 'pending' | 'handed-off'

/**
 * Props dsh's document tab hands to a `text-pages` implementation.
 *
 * The document slot declares no injection face, so the navigation helpers are
 * read from the registration through `getDocumentActions()` instead.
 */
export type DocumdDocumentBodyProps =
  & DocumentPreviewProps
  & PropsLocale<typeof LOCALE_NAMESPACE>

/**
 * Render one file through the docu.md iframe.
 * @param props - tab information, copy, and the injected navigation helpers.
 * @returns the frame, a loading line, or an explicit failure card.
 */
export function PreviewTab(props: PreviewTabProps): ReactElement {
  return (
    <DocumdBoundary where="tab" t={props.t}>
      <PreviewTabBody {...props} />
    </DocumdBoundary>
  )
}

function PreviewTabBody(props: PreviewTabProps): ReactElement {
  const {
    useTabInfo,
    t,
    openResource,
    alternatives,
    openWithKind,
    assetVersion,
    settings,
    dismissTab,
    sessionId,
    suppliedContent,
    addressOverride,
    showSwitcher = true,
  } = props
  const info = useTabInfo()
  const address = addressOverride ?? info.tab.navigation.address
  const tabId: string = info.tab.id
  const settingsSnapshot = useSyncExternalStore(settings.subscribe, settings.getSnapshot)
  const surface = settingsSnapshot.values.surface
  const rememberChoice = settingsSnapshot.values.rememberChoice
  const preferenceApplied = useRef(false)
  const [attempt, setAttempt] = useState(0)
  // Inside dsh's own document tab (`showSwitcher: false`) the user picked this
  // renderer from the host's toolbar: render, never hand off.
  const [handoff, setHandoff] = useState<Handoff>(() =>
    surface === 'conversation' && showSwitcher ? 'pending' : 'sidebar',
  )

  /**
   * Apply a remembered "preview method" choice once per tab.
   *
   * dsh cannot change a type's rank at runtime; it can reopen the same address
   * as another type and replace this tab, which is exactly what the switch
   * does. A remembered kind that no longer exists throws, in which case the
   * stale entry is dropped and this viewer stays.
   */
  useEffect(() => {
    if (preferenceApplied.current) return
    preferenceApplied.current = true
    if (!showSwitcher || !rememberChoice || !address) return
    const remembered = readChoice(address)
    if (!shouldReopenWith(remembered)) return
    try {
      openWithKind(address, remembered, tabId)
    } catch {
      clearChoice(address)
    }
  }, [address, tabId, openWithKind, rememberChoice, showSwitcher])

  // Conversation view: mirror every open; hand off only when it is showing
  // and the document was not asked for in the right column. (Normally the
  // open was already answered by the view — `open-redirect` — and no tab is
  // mounted at all; this is the path for an open that bypassed it.)
  useEffect(() => {
    if (handoff !== 'pending') return
    const requestedSidebar = address ? isSidebarPinned(address) || consumeSidebarOpen(address) : false
    const viewActive = isConversationViewActive(sessionId)
    if (address && !requestedSidebar) publishDocument(sessionId, address)
    report('client.handoff', { address, sessionId, tabId, surface, viewActive, requestedSidebar })
    if (address && surface === 'conversation' && viewActive && !requestedSidebar) {
      setHandoff('handed-off')
      dismissTab(sessionId, tabId)
      return
    }
    setHandoff('sidebar')
  }, [handoff, address, sessionId, tabId, dismissTab, surface])

  // A tab that is already open is revealed, not mounted, when its file is
  // clicked again: mirror (and, on the conversation surface with the view
  // showing, hand off) on that reveal too. A pinned tab keeps its document.
  const visible = info.tab.visible
  useEffect(() => {
    if (!showSwitcher || !visible || handoff !== 'sidebar' || !address) return
    const requestedSidebar = consumeSidebarOpen(address)
    if (requestedSidebar) return
    publishDocument(sessionId, address)
    const viewActive = isConversationViewActive(sessionId)
    report('client.reveal', { address, sessionId, tabId, surface, viewActive, pinned: isSidebarPinned(address) })
    if (surface === 'conversation' && viewActive && !isSidebarPinned(address)) {
      setHandoff('handed-off')
      dismissTab(sessionId, tabId)
    }
  }, [visible, showSwitcher, handoff, address, sessionId, dismissTab, surface])

  if (handoff !== 'sidebar') {
    return <div className="dm-pane" data-documd-handoff={handoff} />
  }

  return (
    <DocumentFrame
      address={address}
      sessionId={sessionId}
      assetVersion={assetVersion}
      t={t}
      openResource={openResource}
      {...(suppliedContent === undefined ? {} : { suppliedContent })}
      attempt={attempt}
      onRetry={() => {
        setAttempt((value) => value + 1)
      }}
      toolbar={() => (
        <>
          {surface === 'conversation' && (
            <div className="dm-hint" data-documd-hint>
              {t('conversation.hint', { view: t('view.title') })}
            </div>
          )}
          {showSwitcher && (
            <div className="dm-switch" data-documd-switch>
              <SurfaceToggle settings={settings} t={t} />
              <ViewerSwitcher
                t={t}
                address={address}
                alternatives={alternatives(address)}
                openWith={(file, kind) => openWithKind(file, kind, tabId)}
                remember={rememberChoice}
              />
            </div>
          )}
        </>
      )}
    />
  )
}

/**
 * The same viewer, registered as one option in dsh's own preview.
 *
 * dsh reads text pages itself and hands them over, so this body only creates a
 * token for assets and pushes the supplied text into the frame. dsh's toolbar
 * already owns the "打开方式" switch here; ours would be redundant.
 *
 * @param props - document-slot props.
 * @returns the frame, or `null` for content kinds this viewer cannot show.
 */
export function DocumdDocumentBody(props: DocumdDocumentBodyProps): ReactElement | null {
  const content: DocumentContent = props.content
  if (content.kind !== 'text') return null
  const actions = getDocumentActions()
  return (
    <DocumdBoundary where="document" t={props.t}>
      <DocumentFrame
        address={props.resourceAddress}
        assetVersion={actions?.assetVersion ?? ''}
        t={props.t}
        openResource={actions?.openResource ?? (() => {})}
        suppliedContent={content.text}
      />
    </DocumdBoundary>
  )
}
