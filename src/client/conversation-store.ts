/**
 * Per-session document state of the conversation view.
 *
 * The host mounts only the conversation view that is currently selected, and
 * nothing outside the header can select a view. So the sidebar body and the
 * view communicate through this module instead:
 *
 *   - the view marks its session "active" while it is mounted;
 *   - a sidebar tab that opens for an active session publishes its address
 *     here and closes itself, instead of rendering the document twice;
 *   - the view shows the published address, and the list of recently opened
 *     documents survives a reload (localStorage, when present).
 *
 * The module is React-aware only through `useSyncExternalStore`; everything
 * else is plain state so the policy is unit-tested without a DOM.
 *
 * @module dsh-plugin-zn-documd/client/conversation-store
 */

import { useSyncExternalStore } from 'react'

/** The document the conversation view shows, and a serial that changes per open. */
export interface ConversationDocument {
  readonly address: string
  readonly nonce: number
}

/** How many recent documents are kept per session. */
export const RECENT_LIMIT = 20

/**
 * localStorage key prefix; one JSON record per session.
 * Keep the original prefix after the package rename so recent documents survive upgrades.
 */
export const CONVERSATION_STORAGE_PREFIX = 'dsh.documd.conversation.'

interface Entry {
  readonly document: ConversationDocument | undefined
  readonly recent: readonly string[]
}

interface StoredRecord {
  readonly address?: unknown
  readonly recent?: unknown
}

const EMPTY: Entry = { document: undefined, recent: Object.freeze([]) as readonly string[] }

/** How long a "open in the sidebar" request stays valid (the tab mounts within a moment). */
export const SIDEBAR_REQUEST_TTL_MS = 5000

interface SidebarRequest {
  readonly address: string
  readonly expires: number
}

const entries = new Map<string, Entry>()
const listeners = new Map<string, Set<() => void>>()
const activeViews = new Set<string>()
const sidebarBypass: SidebarRequest[] = []
/** Addresses the user asked for the sidebar explicitly; their tabs outlive a view switch. */
const sidebarPins = new Set<string>()
let nonceCounter = 0

/** `undefined` = use the global `localStorage` when present; `null` = no persistence. */
let storageOverride: Storage | null | undefined

function resolveStorage(): Storage | null {
  if (storageOverride !== undefined) return storageOverride
  try {
    return typeof localStorage === 'undefined' ? null : localStorage
  } catch {
    return null
  }
}

function storageKey(sessionId: string): string {
  return `${CONVERSATION_STORAGE_PREFIX}${sessionId}`
}

function parseStored(raw: string | null): Entry {
  if (!raw) return EMPTY
  try {
    const parsed = JSON.parse(raw) as StoredRecord
    const address = typeof parsed.address === 'string' && parsed.address ? parsed.address : undefined
    const recent = Array.isArray(parsed.recent)
      ? parsed.recent.filter((item): item is string => typeof item === 'string' && item !== '')
      : []
    if (address === undefined && recent.length === 0) return EMPTY
    return {
      document: address === undefined ? undefined : { address, nonce: 0 },
      recent: Object.freeze([...new Set(recent)].slice(0, RECENT_LIMIT)),
    }
  } catch {
    return EMPTY
  }
}

function entryOf(sessionId: string): Entry {
  let entry = entries.get(sessionId)
  if (entry === undefined) {
    const storage = resolveStorage()
    let raw: string | null = null
    try {
      raw = storage?.getItem(storageKey(sessionId)) ?? null
    } catch {
      raw = null
    }
    entry = parseStored(raw)
    entries.set(sessionId, entry)
  }
  return entry
}

function persist(sessionId: string, entry: Entry): void {
  const storage = resolveStorage()
  if (!storage) return
  try {
    if (entry.document === undefined && entry.recent.length === 0) {
      storage.removeItem(storageKey(sessionId))
      return
    }
    const record: StoredRecord = {
      ...(entry.document ? { address: entry.document.address } : {}),
      recent: [...entry.recent],
    }
    storage.setItem(storageKey(sessionId), JSON.stringify(record))
  } catch {
    // A full or disabled storage only costs persistence across reloads.
  }
}

function emit(sessionId: string): void {
  const set = listeners.get(sessionId)
  if (!set) return
  for (const listener of set) listener()
}

function update(sessionId: string, patch: (entry: Entry) => Entry): void {
  const current = entryOf(sessionId)
  const next = patch(current)
  if (next === current) return
  entries.set(sessionId, next)
  persist(sessionId, next)
  emit(sessionId)
}

/**
 * Show a document in the conversation view of one session.
 * @param sessionId - the session whose view should show it.
 * @param address - the `dsh-resource://file/…` address.
 */
export function publishDocument(sessionId: string, address: string): void {
  update(sessionId, (entry) => {
    // The same document again is not a new document: the view keeps what it
    // shows (no re-render, no flash); only the recent list learns the click.
    const document = entry.document?.address === address ? entry.document : { address, nonce: ++nonceCounter }
    return {
      document,
      recent: Object.freeze([address, ...entry.recent.filter((item) => item !== address)].slice(0, RECENT_LIMIT)),
    }
  })
}

/**
 * Close the document the view shows; the recent list is kept.
 * @param sessionId - the session whose view should empty.
 */
export function clearDocument(sessionId: string): void {
  update(sessionId, (entry) => entry.document === undefined ? entry : { ...entry, document: undefined })
}

/**
 * Drop one address from the recent list.
 * @param sessionId - the session the list belongs to.
 * @param address - the address to forget.
 */
export function forgetRecent(sessionId: string, address: string): void {
  update(sessionId, (entry) => {
    const recent = entry.recent.filter((item) => item !== address)
    if (recent.length === entry.recent.length) return entry
    return {
      document: entry.document?.address === address ? undefined : entry.document,
      recent: Object.freeze(recent),
    }
  })
}

/** @returns the recent documents of one session, most recent first. */
export function recentDocuments(sessionId: string): readonly string[] {
  return entryOf(sessionId).recent
}

/** @returns the document the view shows for the session, if any. */
export function conversationDocument(sessionId: string): ConversationDocument | undefined {
  return entryOf(sessionId).document
}

/**
 * Record whether this plugin's conversation view is mounted for a session.
 * @param sessionId - the session.
 * @param active - `true` while the view is showing.
 */
export function markConversationViewActive(sessionId: string, active: boolean): void {
  if (active) activeViews.add(sessionId)
  else activeViews.delete(sessionId)
}

/** @returns whether the conversation view is showing for the session. */
export function isConversationViewActive(sessionId: string): boolean {
  return activeViews.has(sessionId)
}

/**
 * Ask for one address to render in the sidebar even while the conversation
 * view is active (the view's "open in sidebar" button). The tab that mounts
 * for it consumes the request; one nobody consumes expires after
 * {@link SIDEBAR_REQUEST_TTL_MS}, so it cannot divert a later click. The
 * address is also pinned: the view leaves a tab that shows it open.
 * @param address - the address about to open in the sidebar.
 */
export function requestSidebarOpen(address: string): void {
  pruneSidebarRequests(Date.now())
  sidebarBypass.push({ address, expires: Date.now() + SIDEBAR_REQUEST_TTL_MS })
  while (sidebarBypass.length > 8) sidebarBypass.shift()
  sidebarPins.add(address)
}

/** @returns whether the user asked for this address to stay in the sidebar. */
export function isSidebarPinned(address: string): boolean {
  return sidebarPins.has(address)
}

/**
 * Keep only the pins whose tab is still open (a pin outliving its tab would
 * shield a later, ordinary open of the same file).
 * @param openAddresses - the addresses of the session's open docu.md tabs.
 */
export function retainSidebarPins(openAddresses: readonly string[]): void {
  for (const address of [...sidebarPins]) {
    if (!openAddresses.includes(address)) sidebarPins.delete(address)
  }
}

/**
 * Take the sidebar request for one address, if any is still valid.
 * @param address - the address the tab opened for.
 * @returns `true` once per {@link requestSidebarOpen}.
 */
export function consumeSidebarOpen(address: string): boolean {
  const now = Date.now()
  pruneSidebarRequests(now)
  const index = sidebarBypass.findIndex((request) => request.address === address)
  if (index === -1) return false
  sidebarBypass.splice(index, 1)
  return true
}

function pruneSidebarRequests(now: number): void {
  for (let index = sidebarBypass.length - 1; index >= 0; index -= 1) {
    if (sidebarBypass[index]!.expires <= now) sidebarBypass.splice(index, 1)
  }
}

/** Forget every in-memory record (tests and plugin unload). */
export function resetConversationStore(): void {
  entries.clear()
  listeners.clear()
  activeViews.clear()
  sidebarBypass.length = 0
  sidebarPins.clear()
  nonceCounter = 0
}

/**
 * Choose the storage used for persistence.
 * @param storage - a `Storage`, `null` to disable, `undefined` for `localStorage`.
 */
export function setConversationStorage(storage: Storage | null | undefined): void {
  storageOverride = storage
  resetConversationStore()
}

function subscribe(sessionId: string): (listener: () => void) => () => void {
  return (listener) => {
    let set = listeners.get(sessionId)
    if (!set) {
      set = new Set()
      listeners.set(sessionId, set)
    }
    set.add(listener)
    return () => {
      const current = listeners.get(sessionId)
      if (!current) return
      current.delete(listener)
      if (current.size === 0) listeners.delete(sessionId)
    }
  }
}

/**
 * The document the view shows, or `undefined` while empty.
 * @param sessionId - the session.
 * @returns the current document.
 */
export function useConversationDocument(sessionId: string): ConversationDocument | undefined {
  return useSyncExternalStore(subscribe(sessionId), () => entryOf(sessionId).document)
}

/**
 * The recent documents of the session.
 * @param sessionId - the session.
 * @returns the list, most recent first.
 */
export function useRecentDocuments(sessionId: string): readonly string[] {
  return useSyncExternalStore(subscribe(sessionId), () => entryOf(sessionId).recent)
}
