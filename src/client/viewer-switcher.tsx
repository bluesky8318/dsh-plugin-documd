/**
 * "打开方式": hand the open document to another viewer.
 *
 * dsh cannot change a registered type's rank at runtime, but it can reopen the
 * same address as another type — which is exactly what the right column's own
 * switch does. This is the same control for both surfaces of this plugin: the
 * sidebar tab replaces itself, the conversation view opens the chosen viewer in
 * the right column and returns to its empty state. With `remember`, the picked
 * kind is stored per extension (`preferences`), so the next file of that type
 * goes straight to that viewer.
 *
 * @module dsh-plugin-zn-documd/client/viewer-switcher
 */

import type { ReactElement } from 'react'
import { useState } from 'react'
import { OWN_KINDS, VIEWER_KIND } from '../shared/contract'
import type { DocumdTranslate } from './document-frame'
import { clearChoice, readChoice, writeChoice } from './preferences'

/** One other type that can render the same address. */
export interface ViewerOption {
  readonly kind: string
  readonly title: string
  /** Definition id; tells apart two viewers that title a file the same way. */
  readonly id?: string
}

export interface ViewerSwitcherProps {
  readonly t: DocumdTranslate
  /** The open file address. */
  readonly address: string
  /** Every other registered type that can open the address (titles resolved). */
  readonly alternatives: readonly ViewerOption[]
  /**
   * Reopen the address with the chosen type.
   * @param address - the file address.
   * @param kind - the chosen type.
   */
  readonly openWith: (address: string, kind: string) => void
  /** Remember the picked type for this extension. */
  readonly remember: boolean
  /** Called after a successful hand-off. */
  readonly onSwitched?: (kind: string) => void
}

/**
 * Options worth listing: every type that is not this plugin's own.
 * @param alternatives - candidates as the sidebar registry ranks them.
 * @returns the other viewers, in rank order.
 */
export function otherViewers(alternatives: readonly ViewerOption[]): ViewerOption[] {
  return alternatives
    .filter((candidate) => !OWN_KINDS.includes(candidate.kind) && candidate.kind !== VIEWER_KIND)
    .map((candidate) => ({ kind: candidate.kind, title: candidate.title, ...(candidate.id ? { id: candidate.id } : {}) }))
}

/**
 * A resource tab is titled by its file, so two other viewers of the same
 * document read the same ("README.md"); the definition id tells them apart.
 */
export function optionLabel(option: ViewerOption, sharedTitles: ReadonlySet<string>): string {
  if (option.id && sharedTitles.has(option.title)) return `${option.title} · ${option.id}`
  return option.title
}

/** Titles that more than one option shares. */
export function sharedTitles(options: readonly ViewerOption[]): Set<string> {
  const seen = new Set<string>()
  const shared = new Set<string>()
  for (const option of options) {
    if (seen.has(option.title)) shared.add(option.title)
    seen.add(option.title)
  }
  return shared
}

/**
 * Render the switch.
 *
 * The list shows this viewer as the current choice followed by the others, so
 * the control reads as "what is this file open with". Choosing another one
 * hands the document over; the select keeps showing the current viewer because
 * this component goes away with the document.
 *
 * @param props - copy, address, candidates, and the hand-off action.
 * @returns the labelled select, with a reset button when a choice is remembered.
 */
export function ViewerSwitcher(props: ViewerSwitcherProps): ReactElement {
  const { t, address, alternatives, openWith, remember, onSwitched } = props
  const options = otherViewers(alternatives)
  const titles = sharedTitles([...options, { kind: VIEWER_KIND, title: t('switch.current') }])
  const [remembered, setRemembered] = useState(() => readChoice(address) !== undefined)
  const [failed, setFailed] = useState(false)

  const choose = (kind: string): void => {
    if (!kind || kind === VIEWER_KIND) return
    setFailed(false)
    try {
      if (remember) writeChoice(address, kind)
      openWith(address, kind)
      onSwitched?.(kind)
    } catch {
      // An unregistered kind is a stale option: forget it and stay here.
      clearChoice(address)
      setRemembered(false)
      setFailed(true)
    }
  }

  return (
    <label className="dm-switcher" data-documd-switch>
      <span className="dm-switcher-label">{t('switch.label')}</span>
      <select
        className="dm-switcher-select"
        value={VIEWER_KIND}
        aria-label={t('switch.label')}
        disabled={options.length === 0}
        onChange={(event) => {
          choose(event.currentTarget.value)
        }}
      >
        <option value={VIEWER_KIND}>{t('switch.current')}</option>
        {options.map((option) => (
          <option key={option.kind} value={option.kind}>{optionLabel(option, titles)}</option>
        ))}
      </select>
      {options.length === 0 && <span className="dm-switcher-note">{t('switch.none')}</span>}
      {remember && remembered && (
        <button
          type="button"
          className="dm-switcher-reset"
          title={t('switch.resetHelp')}
          onClick={() => {
            clearChoice(address)
            setRemembered(false)
          }}
        >
          {t('switch.reset')}
        </button>
      )}
      {failed && (
        <span className="dm-switcher-note" role="status" data-documd-switch-failed>{t('switch.failed')}</span>
      )}
    </label>
  )
}
