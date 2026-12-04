import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { Context } from '@deepseek-ai/cordis'
import {
  CONVERSATION_VIEW_ID,
  DOCUMENT_BODY_ID,
  NATIVE_KIND,
  NATIVE_TAB_ID,
  UNSUPPORTED_KIND,
  UNSUPPORTED_TAB_ID,
  VIEWER_KIND,
  VIEWER_TAB_ID,
} from '../src/shared/contract.ts'
import { FALLBACK_OPTIONS, type PreviewOptions } from '../src/client/options.ts'
import {
  createViewerActions,
  registerConversationView,
  registerCore,
  registerSettingsCard,
} from '../src/client/registration.ts'
import {
  conversationDocument,
  markConversationViewActive,
  requestSidebarOpen,
  resetConversationStore,
  setConversationStorage,
} from '../src/client/conversation-store.ts'
import { SettingsController, type SettingsValues } from '../src/client/settings.ts'

/** One registered entry, whatever produced it. */
interface Registered {
  readonly surface: string
  readonly options: Record<string, unknown>
  disposed: boolean
}

interface OpenTab {
  sessionId: string
  tabId: string
  kind: string
  contentId: string
}

interface FileAction {
  id: string
  label: () => string
  when: (row: { path: string; isDir: boolean }) => boolean
  run: (context: { path: string; sessionId?: string; fail: (message: string) => void }) => void
}

/**
 * A client context with just enough of the host to record registrations.
 *
 * `effect` runs the registration at once (as cordis does) and hands back a
 * disposer that records its own call, so a plan can be checked for teardown.
 */
function fakeContext(fileActions?: FileAction[], candidates: readonly { kind: string }[] = []): {
  ctx: Context
  registered: Registered[]
  openResource: ReturnType<typeof vi.fn>
  openResourceIn: ReturnType<typeof vi.fn>
  hide: ReturnType<typeof vi.fn>
  close: ReturnType<typeof vi.fn>
  teardownOrder: number[]
  setOpenTabs: (tabs: readonly OpenTab[]) => void
} {
  const registered: Registered[] = []
  const teardownOrder: number[] = []
  let effectCount = 0
  const openResource = vi.fn()
  const openResourceIn = vi.fn()
  const hide = vi.fn()
  const close = vi.fn()
  let openTabs: readonly OpenTab[] = []
  const setOpenTabs = (tabs: readonly OpenTab[]): void => {
    openTabs = tabs
  }
  const record = (surface: string, options: Record<string, unknown>): (() => void) => {
    const entry: Registered = { surface, options, disposed: false }
    registered.push(entry)
    return () => {
      entry.disposed = true
    }
  }
  const ctx = {
    effect: (register: () => unknown) => {
      const dispose = register() as () => void
      const index = effectCount++
      return () => {
        teardownOrder.push(index)
        dispose()
      }
    },
    locale: { bind: () => (key: string) => key },
    slots: {
      inject: (_owner: string, register: () => unknown) => register(),
      register: (options: Record<string, unknown>) => record(`slot:${String(options.name)}`, options),
    },
    sidebarRightTabs: {
      register: (definition: Record<string, unknown>) => record('tabType', definition),
      // The host ranks every type that recognizes an address; tests state the winner.
      candidates: () => candidates,
    },
    sidebarRight: {
      openResource,
      openResourceIn,
      // The session on screen, as the host reports it for a plain open.
      mounted: { getSnapshot: () => 's1' },
      openTabs: { getSnapshot: () => openTabs },
      hide,
      close,
    },
    documentPreviews: {
      register: (options: Record<string, unknown>) => record('documentPreview', options),
    },
    configForms: { get: () => undefined },
    reflect: {
      get: () => (fileActions ? { registerFileAction: (action: FileAction) => {
        fileActions.push(action)
        return () => {}
      } } : undefined),
    },
  }
  return { ctx: ctx as unknown as Context, registered, openResource, openResourceIn, hide, close, teardownOrder, setOpenTabs }
}

const auto: PreviewOptions = { ...FALLBACK_OPTIONS, mode: 'auto', priority: 'extension', surface: 'conversation' }
const settingsFor = (values: SettingsValues): SettingsController => new SettingsController(undefined, values)

const live = (registered: Registered[], surface: string): Registered[] =>
  registered.filter((entry) => entry.surface === surface && !entry.disposed)

const injectOf = (entry: Registered | undefined): Record<string, (...args: never[]) => unknown> =>
  (entry!.options.inject as () => Record<string, (...args: never[]) => unknown>)()

const DOC = 'dsh-resource://file/session/s1/a.md'
const OTHER = 'dsh-resource://file/session/s1/b.docx'

describe('registerCore', () => {
  beforeEach(() => {
    setConversationStorage(null)
    resetConversationStore()
  })

  it('registers the types, the bodies and the preview, and never the view', () => {
    const { ctx, registered } = fakeContext()
    const actions = createViewerActions(ctx, settingsFor(auto), auto)
    registerCore(ctx, auto, actions)

    expect(live(registered, 'slot:conversation.view')).toHaveLength(0)

    const types = live(registered, 'tabType').map((entry) => entry.options)
    expect(types.map((type) => [type.id, type.kind, type.priority])).toEqual([
      [VIEWER_TAB_ID, VIEWER_KIND, 'extension'],
      [NATIVE_TAB_ID, NATIVE_KIND, 'extension'],
      // The office/archive card never takes the extension band from other plugins.
      [UNSUPPORTED_TAB_ID, UNSUPPORTED_KIND, 'builtin'],
    ])

    expect(live(registered, 'slot:sidebar.right.pane.tab').map((entry) => entry.options.key)).toEqual([
      VIEWER_TAB_ID,
      NATIVE_TAB_ID,
      UNSUPPORTED_TAB_ID,
    ])
    expect(live(registered, 'documentPreview')).toHaveLength(1)
    expect(live(registered, 'slot:sidebar.right.tab.document')[0]?.options.key).toBe(DOCUMENT_BODY_ID)
    // (The open redirect is a wrapped method, not a slot, so it is not listed.)
    expect(registered).toHaveLength(8)
  })

  it('in manual mode only makes the viewer nameable', () => {
    const { ctx, registered } = fakeContext()
    const manual: PreviewOptions = { ...FALLBACK_OPTIONS, mode: 'manual', priority: 'extension' }
    registerCore(ctx, manual, createViewerActions(ctx, settingsFor(manual), manual))
    const types = live(registered, 'tabType').map((entry) => entry.options)
    expect(types.map((type) => [type.kind, type.priority])).toEqual([
      [VIEWER_KIND, 'fallback'],
      [UNSUPPORTED_KIND, 'builtin'],
    ])
    // The document preview and the file-tree action are how the user reaches the viewer.
    expect(live(registered, 'slot:sidebar.right.pane.tab').map((entry) => entry.options.key)).toEqual([
      VIEWER_TAB_ID,
      UNSUPPORTED_TAB_ID,
    ])
    expect(live(registered, 'slot:sidebar.right.tab.document')).toHaveLength(1)
    expect(registered).toHaveLength(6)
  })

  it('registers nothing when off, not even the file action', () => {
    const fileActions: FileAction[] = []
    const { ctx, registered } = fakeContext(fileActions)
    const off: PreviewOptions = { ...FALLBACK_OPTIONS, mode: 'off' }
    registerCore(ctx, off, createViewerActions(ctx, settingsFor(off), off))
    expect(registered).toEqual([])
    expect(fileActions).toEqual([])
  })

  it('hands the same face to the view and the viewer body', () => {
    const { ctx, registered } = fakeContext()
    const settings = settingsFor(auto)
    const actions = createViewerActions(ctx, settings, auto)
    registerCore(ctx, auto, actions)
    registerConversationView(ctx, actions)

    const view = live(registered, 'slot:conversation.view')[0]?.options
    expect(view).toMatchObject({ id: CONVERSATION_VIEW_ID, order: 30, label: expect.any(Function) })
    expect((view!.label as () => string)()).toBe('view.title')
    expect(injectOf(live(registered, 'slot:conversation.view')[0])).toBe(actions)
    expect(injectOf(live(registered, 'slot:sidebar.right.pane.tab')[0])).toBe(actions)
    expect(actions.settings).toBe(settings)
    expect(actions.assetVersion).toBe(auto.assetVersion)
    expect(typeof actions.dismissTab).toBe('function')
    expect(typeof actions.dismissMirrored).toBe('function')
    expect(typeof actions.dismissMirrorsOf).toBe('function')
  })

  it('closes only the tabs that show the very document the view took', () => {
    const { ctx, hide, close, setOpenTabs } = fakeContext()
    const { dismissMirrorsOf } = createViewerActions(ctx, settingsFor(auto), auto)
    requestSidebarOpen(DOC)
    setOpenTabs([
      { sessionId: 's1', tabId: 'pinned', kind: VIEWER_KIND, contentId: DOC },
      { sessionId: 's1', tabId: 'mirror', kind: VIEWER_KIND, contentId: OTHER },
      { sessionId: 's1', tabId: 'editor', kind: 'editor', contentId: OTHER },
      { sessionId: 's2', tabId: 'other-session', kind: VIEWER_KIND, contentId: OTHER },
    ])
    dismissMirrorsOf('s1', OTHER)
    expect(close).toHaveBeenCalledTimes(1)
    expect(close).toHaveBeenCalledWith('mirror')
    expect(hide).not.toHaveBeenCalled()
    // Asked for the sidebar: nothing closes.
    close.mockClear()
    dismissMirrorsOf('s1', DOC)
    expect(close).not.toHaveBeenCalled()
  })

  it('answers an open in the conversation view while the view is showing', () => {
    const { ctx, openResource, openResourceIn: forwarded, close, setOpenTabs } = fakeContext([], [{ kind: VIEWER_KIND }])
    const dispose = registerCore(ctx, auto, createViewerActions(ctx, settingsFor(auto), auto))
    const openResourceIn = (ctx.sidebarRight as unknown as {
      openResourceIn: (sessionId: string, address: string, options?: unknown) => void
    }).openResourceIn

    markConversationViewActive('s1', true)
    setOpenTabs([
      { sessionId: 's1', tabId: 'mirror', kind: VIEWER_KIND, contentId: DOC },
      { sessionId: 's1', tabId: 'editor', kind: 'editor', contentId: OTHER },
    ])
    ctx.sidebarRight.openResource(DOC)
    // No tab, no column: the document only shows up in the view.
    expect(openResource).not.toHaveBeenCalled()
    expect(conversationDocument('s1')?.address).toBe(DOC)
    expect(close).toHaveBeenCalledTimes(1)
    expect(close).toHaveBeenCalledWith('mirror')
    // The same through the tab-domain path (tab actions, the conversation's links).
    openResourceIn('s1', DOC)
    expect(openResource).not.toHaveBeenCalled()
    expect(forwarded).not.toHaveBeenCalled()
    openResource.mockClear()
    close.mockClear()

    // Another view on screen: the right column opens the tab as usual.
    markConversationViewActive('s1', false)
    ctx.sidebarRight.openResource(DOC)
    expect(openResource).toHaveBeenCalledTimes(1)
    expect(openResource).toHaveBeenCalledWith(DOC)

    // A caller that names another type gets it, whatever is on screen.
    markConversationViewActive('s1', true)
    ctx.sidebarRight.openResource(OTHER, { kind: 'editor' })
    expect(openResource).toHaveBeenLastCalledWith(OTHER, { kind: 'editor' })

    // "在右侧栏打开" is honoured: the one-shot request goes to the column.
    requestSidebarOpen(OTHER)
    ctx.sidebarRight.openResource(OTHER, { kind: VIEWER_KIND })
    expect(openResource).toHaveBeenLastCalledWith(OTHER, { kind: VIEWER_KIND })

    // Disposing the plan puts the host's own methods back.
    dispose()
    ctx.sidebarRight.openResource(DOC)
    expect(openResource).toHaveBeenLastCalledWith(DOC)
    openResourceIn('s1', DOC)
    expect(forwarded).toHaveBeenCalledWith('s1', DOC)
  })

  it('registers the conversation view on demand and takes it away on dispose', () => {
    const { ctx, registered } = fakeContext()
    const actions = createViewerActions(ctx, settingsFor(auto), auto)
    const dispose = registerConversationView(ctx, actions)
    expect(live(registered, 'slot:conversation.view')).toHaveLength(1)
    dispose()
    expect(live(registered, 'slot:conversation.view')).toHaveLength(0)
  })

  it('closes a handed-off tab, collapsing the column only when it was alone', () => {
    const { ctx, hide, close, setOpenTabs } = fakeContext()
    const { dismissTab } = createViewerActions(ctx, settingsFor(auto), auto)

    setOpenTabs([{ sessionId: 's1', tabId: 't1', kind: VIEWER_KIND, contentId: DOC }])
    dismissTab('s1', 't1')
    expect(hide).toHaveBeenCalledWith('t1')
    expect(close).toHaveBeenCalledTimes(1)
    expect(close).toHaveBeenCalledWith('t1')

    hide.mockClear()
    close.mockClear()
    setOpenTabs([
      { sessionId: 's1', tabId: 't1', kind: VIEWER_KIND, contentId: DOC },
      { sessionId: 's1', tabId: 't2', kind: 'other', contentId: OTHER },
    ])
    dismissTab('s1', 't1')
    // Another tab keeps the column open; only the guide tab would not.
    expect(hide).not.toHaveBeenCalled()
    expect(close).toHaveBeenCalledTimes(1)
    expect(close).toHaveBeenCalledWith('t1')
  })

  it('dismisses the mirrored tabs but keeps the one asked for the sidebar', () => {
    setConversationStorage(null)
    resetConversationStore()
    const { ctx, hide, close, setOpenTabs } = fakeContext()
    const { dismissMirrored } = createViewerActions(ctx, settingsFor(auto), auto)
    requestSidebarOpen(DOC)
    setOpenTabs([
      { sessionId: 's1', tabId: 'pinned', kind: VIEWER_KIND, contentId: DOC },
      { sessionId: 's1', tabId: 'mirror', kind: VIEWER_KIND, contentId: OTHER },
      { sessionId: 's2', tabId: 'other-session', kind: VIEWER_KIND, contentId: OTHER },
      { sessionId: 's1', tabId: 'guide', kind: 'guide', contentId: 'guide' },
    ])
    dismissMirrored('s1')
    // The guide keeps the column open, so no collapse; only the mirror goes.
    expect(hide).not.toHaveBeenCalled()
    expect(close).toHaveBeenCalledTimes(1)
    expect(close).toHaveBeenCalledWith('mirror')
  })

  it('offers a file-tree action when dsh-better-sidebar is present', () => {
    const fileActions: FileAction[] = []
    const { ctx, openResource } = fakeContext(fileActions)
    const manual: PreviewOptions = { ...FALLBACK_OPTIONS, mode: 'manual' }
    registerCore(ctx, manual, createViewerActions(ctx, settingsFor(manual), manual))
    expect(fileActions).toHaveLength(1)
    const action = fileActions[0]!
    expect(action.id).toBe('dsh-plugin-zn-documd:read')
    expect(action.label()).toBe('action.read')
    expect(action.when({ path: '/w/README.md', isDir: false })).toBe(true)
    expect(action.when({ path: '/w/notes.docx', isDir: false })).toBe(false)
    expect(action.when({ path: '/w/src', isDir: true })).toBe(false)

    // The row's session vouches for an absolute path, as every host opener does it.
    action.run({ path: '/w/README.md', sessionId: 's1', fail: () => {} })
    expect(openResource).toHaveBeenLastCalledWith('dsh-resource://file/session/s1//w/README.md', { kind: VIEWER_KIND })
    // A relative path is resolved against the session scope.
    action.run({ path: 'docs/a.md', sessionId: 's1', fail: () => {} })
    expect(openResource).toHaveBeenLastCalledWith('dsh-resource://file/session/s1/docs/a.md', { kind: VIEWER_KIND })
    // Naming the kind is what makes the action work at the fallback band.
    expect(openResource).toHaveBeenCalledTimes(2)

    // Without a session (no row context) the address is session-less.
    action.run({ path: '/w/README.md', fail: () => {} })
    expect(openResource).toHaveBeenLastCalledWith('dsh-resource://file/absolute/w/README.md', { kind: VIEWER_KIND })
  })

  it('tears every registration down in reverse order', () => {
    const { ctx, registered, teardownOrder } = fakeContext()
    const dispose = registerCore(ctx, auto, createViewerActions(ctx, settingsFor(auto), auto))
    // Every effect the plan opened goes — recorded or not (the open redirect is
    // a wrapped method, not a slot) — and the last one registered goes first.
    dispose()
    expect(teardownOrder).toHaveLength(9)
    expect(teardownOrder).toEqual([...Array(9).keys()].reverse())
    expect(registered.every((entry) => entry.disposed)).toBe(true)
  })
})

describe('registerSettingsCard', () => {
  it('registers the card under the plugin id', () => {
    const { ctx, registered } = fakeContext()
    const settings = settingsFor(auto)
    registerSettingsCard(ctx, settings)
    const card = live(registered, 'slot:plugins.bundle.config')[0]?.options
    expect(card).toMatchObject({ key: 'dsh-plugin-zn-documd' })
    const face = (card!.inject as () => { hooks: { settings: { getSnapshot: () => unknown } } })()
    expect(face.hooks.settings.getSnapshot()).toBe(settings.getSnapshot())
  })
})
