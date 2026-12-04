/**
 * Bring the "文档" view to the front.
 *
 * DSH offers no API for a plugin to select a conversation view: the visible
 * view is private state of the conversation package, changed only by its
 * header chips, its More-menu rows and the persisted per-session preference
 * (dsh-client-ui-conversation README: "View 选择规则固定"). What a plugin can
 * do is what the user can do — press the chip. The chips are plain buttons
 * (`[data-conversation-tabs] [role="tab"]`, labelled with the view's title),
 * so this module finds the one that carries this plugin's label and clicks it.
 *
 * The bridge is deliberately narrow: it only ever presses a tab whose label
 * is exactly this plugin's own, inside the conversation's tab list. When the
 * chip is not there (the view overflows into the More menu, the session is
 * blank and renders no header tabs, another plugin stole the label), it
 * reports `unavailable` and the caller falls back to the right column.
 *
 * @module dsh-plugin-zn-documd/client/view-switch
 */

/** The part of a tab element this bridge uses (structural, for tests). */
export interface ViewTabLike {
  readonly textContent: string | null
  getAttribute(name: string): string | null
  click(): void
}

/** The part of the document this bridge uses (structural, for tests). */
export interface ViewTabsRoot {
  querySelectorAll(selector: string): ArrayLike<ViewTabLike>
}

/** Where the conversation package renders its view chips. */
export const CONVERSATION_TABS_SELECTOR = '[data-conversation-tabs] [role="tab"]'

/** What happened when the view was asked for. */
export type SwitchOutcome =
  /** The chip is already selected: the view is on screen. */
  | 'active'
  /** The chip was found and pressed; the view mounts in the next render. */
  | 'requested'
  /** No chip to press: the caller must not assume the view will show. */
  | 'unavailable'

/**
 * Find the view chip that carries `label`.
 * @param root - the document (or anything with `querySelectorAll`).
 * @param label - the view title exactly as rendered, whitespace-trimmed.
 * @returns the chip, or `null` when there is none.
 */
export function findViewTab(root: ViewTabsRoot, label: string): ViewTabLike | null {
  const wanted = label.trim()
  if (!wanted) return null
  let tabs: ArrayLike<ViewTabLike>
  try {
    tabs = root.querySelectorAll(CONVERSATION_TABS_SELECTOR)
  } catch {
    return null
  }
  for (let index = 0; index < tabs.length; index += 1) {
    const tab = tabs[index]
    if (tab && (tab.textContent ?? '').trim() === wanted) return tab
  }
  return null
}

/**
 * Select the view called `label` the way a click on its chip would.
 * @param root - the document to look in; `undefined` when there is none.
 * @param label - the view title.
 * @returns what happened; see `SwitchOutcome`.
 */
export function selectConversationView(root: ViewTabsRoot | undefined, label: string): SwitchOutcome {
  if (!root) return 'unavailable'
  const tab = findViewTab(root, label)
  if (!tab) return 'unavailable'
  if (tab.getAttribute('aria-selected') === 'true') return 'active'
  tab.click()
  return 'requested'
}
