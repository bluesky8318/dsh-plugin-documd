/**
 * The plugin's conversation view: a `conversation.view` entry beside Chat.
 *
 * This is the "session view area" surface; it exists only while documents are
 * set to render in it (`surface: conversation`). The host mounts a view only
 * while it is the session's selected one, and nothing but the header selects
 * views, so this component does not try to switch anything: it marks its
 * session as active while mounted (`conversation-store`), shows whatever
 * document the store holds for that session, and offers its own ways to open
 * one (a path and the recent list) so the view is usable without the right
 * column. "打开方式" hands the document to another viewer — other plugins or
 * dsh's own — which opens it in the right column.
 *
 * @module dsh-plugin-zn-documd/client/conversation-view
 */

import type { ReactElement, FormEvent } from 'react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import type {} from '@deepseek-ai/dsh-client-ui-conversation/client'
import type {
  InjectFace,
  PropsLocale,
  PropsRuntime,
} from '@deepseek-ai/dsh-client-ui-slots'
import {
  VIEWER_KIND,
  basenameOf,
  classifyPath,
  fileAddressForPath,
  parseFileAddress,
} from '../shared/contract'
import {
  clearDocument,
  markConversationViewActive,
  publishDocument,
  requestSidebarOpen,
  useConversationDocument,
  useRecentDocuments,
} from './conversation-store'
import { DocumdBoundary } from './boundary'
import { DocumentFrame } from './document-frame'
import { LOCALE_NAMESPACE } from './locales'
import type { PreviewTabInjected } from './preview-tab'
import { report } from './telemetry'
import { ViewerSwitcher } from './viewer-switcher'
import { SurfaceToggle } from './settings-card'

/** Composed props of the view. */
export type ConversationDocViewProps =
  & PropsRuntime<'conversation.view'>
  & PropsLocale<typeof LOCALE_NAMESPACE>
  & InjectFace<PreviewTabInjected>

/** Rejected path of the picker, with the reason. */
type PickerIssue = 'not-renderable'

/**
 * Render the document view of one session.
 * @param props - the session id, copy, and the injected navigation helpers.
 * @returns the open document, or the empty state with its picker.
 */
export function ConversationDocView(props: ConversationDocViewProps): ReactElement {
  return (
    <DocumdBoundary where="view" t={props.t}>
      <ConversationDocViewBody {...props} />
    </DocumdBoundary>
  )
}

function ConversationDocViewBody(props: ConversationDocViewProps): ReactElement {
  const {
    sessionId,
    t,
    alternatives,
    openWithKind,
    assetVersion,
    settings,
    dismissMirrorsOf,
  } = props
  const document = useConversationDocument(sessionId)
  const recent = useRecentDocuments(sessionId)
  const settingsSnapshot = useSyncExternalStore(settings.subscribe, settings.getSnapshot)
  const surface = settingsSnapshot.values.surface
  const rememberChoice = settingsSnapshot.values.rememberChoice
  const [attempt, setAttempt] = useState(0)
  const [draft, setDraft] = useState('')
  const [issue, setIssue] = useState<PickerIssue | null>(null)

  // The sidebar tab hands its document over only while this view is mounted.
  // Coming on screen with `surface: conversation` — switched to by an open, or
  // chosen by the user — the tab that merely mirrors the document shown here
  // goes; tabs showing other documents are the user's and stay.
  useEffect(() => {
    markConversationViewActive(sessionId, true)
    report('client.viewMount', { sessionId, surface })
    if (surface === 'conversation' && document !== undefined) dismissMirrorsOf(sessionId, document.address)
    return () => {
      report('client.viewUnmount', { sessionId })
      markConversationViewActive(sessionId, false)
    }
  }, [sessionId, surface, dismissMirrorsOf])

  const open = (address: string): void => {
    publishDocument(sessionId, address)
  }

  const submit = (event: FormEvent<HTMLFormElement>): void => {
    event.preventDefault()
    const path = draft.trim()
    if (!path) return
    const address = fileAddressForPath(sessionId, path)
    const parsed = parseFileAddress(address)
    if (parsed === undefined || classifyPath(parsed.path) !== 'viewer') {
      setIssue('not-renderable')
      return
    }
    setIssue(null)
    setDraft('')
    open(address)
  }

  const picker = (
    <form className="dm-picker" onSubmit={submit}>
      <input
        className="dm-input"
        value={draft}
        placeholder={t('view.pickPlaceholder')}
        aria-label={t('view.pickPlaceholder')}
        spellCheck={false}
        onChange={(event) => {
          setDraft(event.currentTarget.value)
          if (issue) setIssue(null)
        }}
      />
      <button type="submit" className="dm-button">{t('view.pickSubmit')}</button>
    </form>
  )

  if (document === undefined) {
    return (
      <div className="dm-conversation" data-documd-view="empty">
        <div className="dm-status">
          <div className="dm-card">
            <p className="dm-card-title">{t('view.emptyTitle')}</p>
            <p className="dm-card-detail">{t('view.emptyDetail')}</p>
            {picker}
            {issue === 'not-renderable' && (
              <p className="dm-card-issue" data-documd-picker-issue>
                {t('view.unsupportedPath', { path: draft.trim() })}
              </p>
            )}
            {recent.length > 0 && (
              <>
                <p className="dm-card-section">{t('view.recent')}</p>
                <div className="dm-recent" data-documd-recent>
                  {recent.map((address) => (
                    <button
                      key={address}
                      type="button"
                      className="dm-chip"
                      title={address}
                      onClick={() => {
                        open(address)
                      }}
                    >
                      {basenameOf(address)}
                    </button>
                  ))}
                </div>
              </>
            )}
            <div className="dm-card-footer">
              <SurfaceToggle settings={settings} t={t} />
            </div>
          </div>
        </div>
      </div>
    )
  }

  const address = document.address
  const parsed = parseFileAddress(address)

  return (
    <div className="dm-conversation" data-documd-view="document">
      {/* One frame for the view's whole life: the next document swaps in
          place, so no `key` — remounting would reboot the viewer each time. */}
      <DocumentFrame
        address={address}
        sessionId={sessionId}
        assetVersion={assetVersion}
        t={t}
        openResource={open}
        attempt={attempt}
        onRetry={() => {
          setAttempt((value) => value + 1)
        }}
        toolbar={() => (
          <div className="dm-toolbar" data-documd-toolbar>
            <span className="dm-toolbar-title">{basenameOf(address)}</span>
            {parsed && <span className="dm-toolbar-path" title={parsed.path}>{parsed.path}</span>}
            <span className="dm-toolbar-actions">
              <ViewerSwitcher
                t={t}
                address={address}
                alternatives={alternatives(address)}
                openWith={openWithKind}
                remember={rememberChoice}
                onSwitched={() => {
                  // The chosen viewer shows the file now; come back to the picker.
                  clearDocument(sessionId)
                }}
              />
              <SurfaceToggle settings={settings} t={t} />
              <button
                type="button"
                className="dm-button"
                title={t('view.openInSidebar')}
                onClick={() => {
                  // The view stays selected, so the tab must keep the document.
                  requestSidebarOpen(address)
                  openWithKind(address, VIEWER_KIND)
                }}
              >
                {t('view.openInSidebar')}
              </button>
              <button
                type="button"
                className="dm-button"
                title={t('view.refresh')}
                onClick={() => {
                  setAttempt((value) => value + 1)
                }}
              >
                {t('view.refresh')}
              </button>
              <button
                type="button"
                className="dm-button"
                title={t('view.close')}
                onClick={() => {
                  clearDocument(sessionId)
                }}
              >
                {t('view.close')}
              </button>
            </span>
          </div>
        )}
      />
    </div>
  )
}
