import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  CONVERSATION_STORAGE_PREFIX,
  RECENT_LIMIT,
  SIDEBAR_REQUEST_TTL_MS,
  clearDocument,
  conversationDocument,
  consumeSidebarOpen,
  forgetRecent,
  isConversationViewActive,
  isSidebarPinned,
  markConversationViewActive,
  publishDocument,
  recentDocuments,
  requestSidebarOpen,
  resetConversationStore,
  retainSidebarPins,
  setConversationStorage,
} from '../src/client/conversation-store.ts'

const A = 'dsh-resource://file/session/s1/a.md'
const B = 'dsh-resource://file/session/s1/b.md'
const C = 'dsh-resource://file/absolute/tmp/c.md'

function memoryStorage(): { storage: Storage; data: Map<string, string> } {
  const data = new Map<string, string>()
  const storage = {
    get length() {
      return data.size
    },
    key: (index: number) => [...data.keys()][index] ?? null,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
    clear: () => data.clear(),
  } as unknown as Storage
  return { storage, data }
}

describe('conversation store', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  let current: ReturnType<typeof memoryStorage>

  beforeEach(() => {
    current = memoryStorage()
    setConversationStorage(current.storage)
  })

  it('starts empty and publishes a document with a fresh nonce', () => {
    expect(recentDocuments('s1')).toEqual([])
    expect(conversationDocument('s1')).toBeUndefined()
    publishDocument('s1', A)
    const first = conversationDocument('s1')
    expect(first?.address).toBe(A)
    publishDocument('s1', B)
    expect(conversationDocument('s1')?.address).toBe(B)
    expect(conversationDocument('s1')?.nonce).toBeGreaterThan(first?.nonce ?? 0)
    expect(recentDocuments('s1')).toEqual([B, A])
    // Records are per session.
    expect(conversationDocument('s2')).toBeUndefined()
  })

  it('keeps the most recent document first, without duplicates', () => {
    publishDocument('s1', A)
    publishDocument('s1', B)
    publishDocument('s1', C)
    publishDocument('s1', A)
    expect(recentDocuments('s1')).toEqual([A, C, B])
  })

  it('caps the recent list', () => {
    for (let index = 0; index < RECENT_LIMIT + 5; index += 1) {
      publishDocument('s1', `dsh-resource://file/session/s1/${index}.md`)
    }
    expect(recentDocuments('s1')).toHaveLength(RECENT_LIMIT)
    expect(recentDocuments('s1')?.[0]).toBe(`dsh-resource://file/session/s1/${RECENT_LIMIT + 4}.md`)
  })

  it('closes the document but keeps the history', () => {
    publishDocument('s1', A)
    clearDocument('s1')
    expect(recentDocuments('s1')).toEqual([A])
    const saved = current.data.get(`${CONVERSATION_STORAGE_PREFIX}s1`)
    expect(saved).toBe(JSON.stringify({ recent: [A] }))
  })

  it('forgets one address from the history', () => {
    publishDocument('s1', A)
    publishDocument('s1', B)
    forgetRecent('s1', A)
    expect(recentDocuments('s1')).toEqual([B])
    expect(JSON.parse(current.data.get(`${CONVERSATION_STORAGE_PREFIX}s1`) ?? '{}')).toEqual({
      address: B,
      recent: [B],
    })
  })

  it('restores the last document and history from storage', () => {
    publishDocument('s1', A)
    publishDocument('s1', B)
    // A reload: the in-memory state goes, the storage record stays.
    setConversationStorage(current.storage)
    expect(recentDocuments('s1')).toEqual([B, A])
    expect(JSON.parse(current.data.get(`${CONVERSATION_STORAGE_PREFIX}s1`) ?? '{}')).toEqual({
      address: B,
      recent: [B, A],
    })
  })

  it('ignores corrupt or foreign records', () => {
    current.data.set(`${CONVERSATION_STORAGE_PREFIX}s1`, '{not json')
    expect(recentDocuments('s1')).toEqual([])
    current.data.set(`${CONVERSATION_STORAGE_PREFIX}s2`, JSON.stringify({ address: 42, recent: ['ok.md', 7] }))
    expect(recentDocuments('s2')).toEqual(['ok.md'])
    publishDocument('s1', A)
    expect(recentDocuments('s2')).toEqual(['ok.md'])
  })

  it('tracks whether the view is active, per session', () => {
    expect(isConversationViewActive('s1')).toBe(false)
    markConversationViewActive('s1', true)
    markConversationViewActive('s2', true)
    expect(isConversationViewActive('s1')).toBe(true)
    expect(isConversationViewActive('s2')).toBe(true)
    markConversationViewActive('s1', false)
    expect(isConversationViewActive('s1')).toBe(false)
    expect(isConversationViewActive('s2')).toBe(true)
  })

  it('hands a sidebar request out exactly once, by address', () => {
    expect(consumeSidebarOpen(A)).toBe(false)
    requestSidebarOpen(A)
    requestSidebarOpen(B)
    expect(consumeSidebarOpen(B)).toBe(true)
    expect(consumeSidebarOpen(B)).toBe(false)
    expect(consumeSidebarOpen(A)).toBe(true)
  })

  it('lets an unconsumed sidebar request expire', () => {
    let now = 1_000_000
    const realNow = Date.now
    Date.now = () => now
    try {
      requestSidebarOpen(A)
      now += SIDEBAR_REQUEST_TTL_MS - 1
      expect(consumeSidebarOpen(A)).toBe(true)
      requestSidebarOpen(A)
      now += SIDEBAR_REQUEST_TTL_MS + 1
      expect(consumeSidebarOpen(A)).toBe(false)
      requestSidebarOpen(A)
      expect(consumeSidebarOpen(B)).toBe(false)
      expect(consumeSidebarOpen(A)).toBe(true)
    } finally {
      Date.now = realNow
    }
  })

  it('pins an address only while its sidebar tab stays open', () => {
    resetConversationStore()
    setConversationStorage(current.storage)
    expect(isSidebarPinned(A)).toBe(false)
    requestSidebarOpen(A)
    expect(isSidebarPinned(A)).toBe(true)
    // The view keeps the pin while the tab exists, whichever other tabs come.
    retainSidebarPins([A, B])
    expect(isSidebarPinned(A)).toBe(true)
    // Once that tab is gone the pin goes with it.
    retainSidebarPins([B])
    expect(isSidebarPinned(A)).toBe(false)
    // Expiry of the one-shot request does not touch the pin.
    requestSidebarOpen(C)
    const now = Date.now()
    vi.setSystemTime(now + SIDEBAR_REQUEST_TTL_MS + 1)
    expect(consumeSidebarOpen(C)).toBe(false)
    expect(isSidebarPinned(C)).toBe(true)
    vi.useRealTimers()
  })

  it('works without any storage', () => {
    setConversationStorage(null)
    publishDocument('s1', A)
    expect(recentDocuments('s1')).toEqual([A])
  })
})
