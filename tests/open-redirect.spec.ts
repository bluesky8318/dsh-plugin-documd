import { describe, expect, it, vi } from 'vitest'
import type { Context } from '@deepseek-ai/cordis'
import { VIEWER_KIND } from '../src/shared/contract.ts'
import {
  conversationDocument,
  markConversationViewActive,
  requestSidebarOpen,
  resetConversationStore,
  setConversationStorage,
} from '../src/client/conversation-store.ts'
import { installOpenRedirect, shouldRedirectToView } from '../src/client/open-redirect.ts'
import { SettingsController } from '../src/client/settings.ts'
import { CONVERSATION_TABS_SELECTOR, findViewTab, selectConversationView } from '../src/client/view-switch.ts'

const VIEW = { surface: 'conversation', viewActive: true, switchable: true, requestedSidebar: false, winner: VIEWER_KIND, requestedKind: undefined, destination: undefined }

describe('shouldRedirectToView', () => {
  it('takes a document this plugin claims while the view is showing, or when it can be brought forward', () => {
    expect(shouldRedirectToView(VIEW)).toBe(true)
    // Naming this plugin's kind is the decision itself; nothing needs ranking.
    expect(shouldRedirectToView({ ...VIEW, winner: undefined, requestedKind: VIEWER_KIND })).toBe(true)
    // Another view on screen: still ours when the "文档" chip can be pressed.
    expect(shouldRedirectToView({ ...VIEW, viewActive: false })).toBe(true)
  })

  it('leaves everything else to the right column', () => {
    expect(shouldRedirectToView({ ...VIEW, surface: 'sidebar' })).toBe(false)
    // Neither showing nor reachable (blank session, chip in the More menu).
    expect(shouldRedirectToView({ ...VIEW, viewActive: false, switchable: false })).toBe(false)
    expect(shouldRedirectToView({ ...VIEW, requestedSidebar: true })).toBe(false)
    expect(shouldRedirectToView({ ...VIEW, winner: 'editor' })).toBe(false)
    expect(shouldRedirectToView({ ...VIEW, winner: undefined })).toBe(false)
    expect(shouldRedirectToView({ ...VIEW, requestedKind: 'editor' })).toBe(false)
    expect(shouldRedirectToView({ ...VIEW, destination: 'float' })).toBe(false)
  })
})

/** A right-column service shaped like the host's: methods on the prototype. */
class FakeSidebarRight {
  readonly calls: unknown[][] = []
  onScreen: string | undefined = 's1'
  openResource(address: string, options?: Record<string, unknown>): void {
    this.calls.push(['openResource', address, options ?? {}])
  }
  openResourceIn(sessionId: string, address: string, options?: Record<string, unknown>): void {
    this.calls.push(['openResourceIn', sessionId, address, options ?? {}])
  }
  mounted = { getSnapshot: (): string | undefined => this.onScreen }
}

function fakeContext(service: FakeSidebarRight, winner: string | undefined): Context {
  return {
    sidebarRight: service,
    sidebarRightTabs: { candidates: () => (winner === undefined ? [] : [{ kind: winner }]) },
    locale: { bind: () => (key: string) => (key === 'view.title' ? '文档' : key) },
  } as unknown as Context
}

/** A page with the conversation's header tabs (structural, like the bridge sees it). */
function fakeDocument(labels: string[], selected: string | undefined = labels[0]): {
  document: unknown
  clicks: string[]
} {
  const clicks: string[] = []
  const tabs = labels.map((label) => ({
    textContent: `  ${label}  `,
    getAttribute: (name: string) => (name === 'aria-selected' && label === selected ? 'true' : null),
    click: () => {
      clicks.push(label)
    },
  }))
  return {
    clicks,
    document: { querySelectorAll: (selector: string) => (selector === CONVERSATION_TABS_SELECTOR ? tabs : []) },
  }
}

describe('installOpenRedirect', () => {
  const settings = (): SettingsController => new SettingsController(undefined, {
    mode: 'auto',
    surface: 'conversation',
    priority: 'extension',
    rememberChoice: true,
  })
  const DOC = 'dsh-resource://file/session/s1/a.md'

  const setup = (winner: string | undefined = VIEWER_KIND): { ctx: Context; service: FakeSidebarRight; hooks: ReturnType<typeof vi.fn> } => {
    setConversationStorage(null)
    resetConversationStore()
    const service = new FakeSidebarRight()
    const hooks = vi.fn()
    installOpenRedirect(fakeContext(service, winner), settings(), { dismissMirrorsOf: hooks })
    return { ctx: fakeContext(service, winner), service, hooks }
  }

  it('answers both navigation methods while the view is showing', () => {
    const { ctx, service, hooks } = setup()
    markConversationViewActive('s1', true)
    ctx.sidebarRight.openResource(DOC)
    ;(ctx.sidebarRight as unknown as { openResourceIn: (s: string, a: string) => void }).openResourceIn('s1', DOC)
    expect(service.calls).toEqual([])
    expect(conversationDocument('s1')?.address).toBe(DOC)
    expect(hooks).toHaveBeenCalledWith('s1', DOC)
    expect(hooks).toHaveBeenCalledTimes(2)
  })

  it('passes through when another view is showing, for other sessions, and for other types', () => {
    const { ctx, service } = setup()
    ctx.sidebarRight.openResource(DOC)
    ;(ctx.sidebarRight as unknown as { openResourceIn: (s: string, a: string) => void }).openResourceIn('s2', DOC)
    markConversationViewActive('s1', true)
    service.onScreen = undefined
    ctx.sidebarRight.openResource(DOC)
    service.onScreen = 's1'
    ctx.sidebarRight.openResource(DOC, { destination: 'float' })
    expect(service.calls.map((call) => call[0])).toEqual(['openResource', 'openResourceIn', 'openResource', 'openResource'])
    expect(conversationDocument('s1')).toBeUndefined()
  })

  it('lets the document go to the right column when it was asked for there', () => {
    const { ctx, service } = setup()
    markConversationViewActive('s1', true)
    requestSidebarOpen(DOC)
    ctx.sidebarRight.openResource(DOC, { kind: VIEWER_KIND })
    expect(service.calls).toEqual([['openResource', DOC, { kind: VIEWER_KIND }]])
    // The request was one-shot, but the document stays pinned while its tab is open.
    ctx.sidebarRight.openResource(DOC)
    expect(service.calls).toHaveLength(2)
  })

  it('does not spend a sidebar request on an open it does not answer', () => {
    const { ctx, service } = setup()
    requestSidebarOpen(DOC)
    ctx.sidebarRight.openResource(DOC)
    expect(service.calls).toHaveLength(1)
    markConversationViewActive('s1', true)
    ctx.sidebarRight.openResource(DOC)
    // Still honoured: the earlier request was left for this open.
    expect(service.calls).toHaveLength(2)
  })

  it('brings the view forward by pressing its chip, then answers the open', () => {
    setConversationStorage(null)
    resetConversationStore()
    const service = new FakeSidebarRight()
    const page = fakeDocument(['对话', '轨迹', '文档'])
    const hooks = vi.fn()
    const ctx = fakeContext(service, VIEWER_KIND)
    installOpenRedirect(ctx, settings(), { dismissMirrorsOf: hooks }, { document: page.document as never })
    ctx.sidebarRight.openResource(DOC)
    expect(page.clicks).toEqual(['文档'])
    expect(service.calls).toEqual([])
    expect(conversationDocument('s1')?.address).toBe(DOC)
    // The view is not on screen yet: it dismisses the mirrors itself once mounted.
    expect(hooks).not.toHaveBeenCalled()
  })

  it('leaves the open to the right column when the chip is not on screen', () => {
    setConversationStorage(null)
    resetConversationStore()
    const service = new FakeSidebarRight()
    const page = fakeDocument(['对话', '轨迹'])
    const ctx = fakeContext(service, VIEWER_KIND)
    installOpenRedirect(ctx, settings(), { dismissMirrorsOf: () => {} }, { document: page.document as never })
    ctx.sidebarRight.openResource(DOC)
    expect(page.clicks).toEqual([])
    expect(service.calls.map((call) => call[0])).toEqual(['openResource'])
    expect(conversationDocument('s1')).toBeUndefined()
  })

  it('does not press the chip for a session that is not the one on screen', () => {
    setConversationStorage(null)
    resetConversationStore()
    const service = new FakeSidebarRight()
    service.onScreen = 's9'
    const page = fakeDocument(['对话', '文档'])
    const ctx = fakeContext(service, VIEWER_KIND)
    installOpenRedirect(ctx, settings(), { dismissMirrorsOf: () => {} }, { document: page.document as never })
    ;(ctx.sidebarRight as unknown as { openResourceIn: (s: string, a: string) => void }).openResourceIn('s1', DOC)
    expect(page.clicks).toEqual([])
    expect(service.calls.map((call) => call[0])).toEqual(['openResourceIn'])
  })

  it('restores the prototype methods on dispose', () => {
    setConversationStorage(null)
    resetConversationStore()
    const service = new FakeSidebarRight()
    const ctx = fakeContext(service, VIEWER_KIND)
    const dispose = installOpenRedirect(ctx, settings(), { dismissMirrorsOf: () => {} })
    expect(Object.prototype.hasOwnProperty.call(service, 'openResource')).toBe(true)
    dispose()
    expect(Object.prototype.hasOwnProperty.call(service, 'openResource')).toBe(false)
    expect(Object.prototype.hasOwnProperty.call(service, 'openResourceIn')).toBe(false)
    markConversationViewActive('s1', true)
    service.openResource(DOC)
    expect(service.calls).toHaveLength(1)
  })

  it('leaves a service it cannot wrap untouched', () => {
    setConversationStorage(null)
    resetConversationStore()
    const service = Object.freeze(new FakeSidebarRight())
    const hooks = vi.fn()
    const dispose = installOpenRedirect(fakeContext(service, VIEWER_KIND), settings(), { dismissMirrorsOf: hooks })
    markConversationViewActive('s1', true)
    service.openResource(DOC)
    expect(service.calls).toHaveLength(1)
    expect(hooks).not.toHaveBeenCalled()
    expect(() => dispose()).not.toThrow()
  })
})

describe('view-switch', () => {
  it('finds the chip by its exact label and reports what it did', () => {
    const page = fakeDocument([' 对话 ', '轨迹', '文档', '文档（旧）'])
    expect(selectConversationView(page.document as never, ' 文档 ')).toBe('requested')
    expect(page.clicks).toEqual(['文档'])
    expect(selectConversationView(page.document as never, '')).toBe('unavailable')
    expect(selectConversationView(page.document as never, '不存在的视图')).toBe('unavailable')
    expect(selectConversationView(undefined, '文档')).toBe('unavailable')
  })

  it('tells an already selected chip from one that needs pressing', () => {
    const page = fakeDocument(['对话', '文档'], '文档')
    expect(selectConversationView(page.document as never, '文档')).toBe('active')
    expect(page.clicks).toEqual([])
    expect(findViewTab(page.document as never, '对话')?.getAttribute('aria-selected')).toBe(null)
  })

  it('survives a page that cannot be queried', () => {
    const broken = { querySelectorAll: () => { throw new Error('detached') } }
    expect(selectConversationView(broken as never, '文档')).toBe('unavailable')
  })
})

describe('viewer switcher labels', () => {
  it('tells apart viewers that title a file the same way', async () => {
    const { optionLabel, otherViewers, sharedTitles } = await import('../src/client/viewer-switcher.tsx')
    const options = otherViewers([
      { kind: 'editor', title: 'README.md', id: 'dsh-better-sidebar:editor' },
      { kind: 'text', title: 'README.md', id: 'text-preview' },
      { kind: 'pdf', title: 'PDF', id: 'pdf' },
      { kind: VIEWER_KIND, title: 'README.md' },
    ])
    expect(options.map((option) => option.kind)).toEqual(['editor', 'text', 'pdf'])
    const titles = sharedTitles([...options, { kind: VIEWER_KIND, title: 'docu.md' }])
    expect(optionLabel(options[0]!, titles)).toBe('README.md · dsh-better-sidebar:editor')
    expect(optionLabel(options[1]!, titles)).toBe('README.md · text-preview')
    expect(optionLabel(options[2]!, titles)).toBe('PDF')
  })
})
