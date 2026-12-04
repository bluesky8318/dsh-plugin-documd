/**
 * The plugin's configuration card and the "渲染位置" toggle.
 *
 * The card fills `plugins.bundle.config` on the plugin's page (keyed by the
 * package name). Like every bundle form it reads its own namespace from
 * `ctx.configForms` through the controller in `settings`, reaches the component
 * as the `useSettings` hook, and writes only on 保存 with the revision it read.
 *
 * The toggle is the same setting as two buttons; it lives in the document
 * view's toolbar and in the sidebar tab's, so the render location is one click
 * away from both places it affects.
 *
 * @module dsh-plugin-zn-documd/client/settings-card
 */

import type { ReactElement } from 'react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import type {} from '@deepseek-ai/dsh-client-ui-plugin-manager/client'
import type {
  InjectFace,
  PropsLocale,
  PropsRuntime,
} from '@deepseek-ai/dsh-client-ui-slots'
import {
  PREVIEW_MODES,
  RENDER_SURFACES,
  type PreviewMode,
  type PriorityBand,
  type RenderSurface,
} from '../shared/contract'
import { LOCALE_NAMESPACE } from './locales'
import {
  buildSettingsOps,
  type SettingsController,
  type SettingsFace,
  type SettingsField,
  type SettingsValues,
} from './settings'

/** Resolved plugin defaults (what an `unset` falls back to). */
const DEFAULTS: SettingsValues = { mode: 'manual', surface: 'conversation', priority: 'builtin', rememberChoice: true }

/** Copy of a setting value, e.g. `manual` → `手动（默认）`. */
type Translate = PropsLocale<typeof LOCALE_NAMESPACE>['t']

/** Composed props of the card. */
export type SettingsCardProps =
  & PropsRuntime<'plugins.bundle.config'>
  & PropsLocale<typeof LOCALE_NAMESPACE>
  & InjectFace<SettingsFace>

type SaveStatus = 'idle' | 'saving' | 'saved' | 'failed'

function surfaceLabel(t: Translate, surface: RenderSurface): string {
  return surface === 'conversation' ? t('surface.conversation') : t('surface.sidebar')
}

function modeLabel(t: Translate, mode: PreviewMode): string {
  return mode === 'manual' ? t('mode.manual') : mode === 'auto' ? t('mode.auto') : t('mode.off')
}

function priorityLabel(t: Translate, priority: PriorityBand): string {
  return t(`priority.${priority}`)
}

/**
 * Two buttons that switch where documents render.
 * @param props - the controller and copy.
 * @returns the toggle, or `null` while the settings are unreachable.
 */
export function SurfaceToggle(props: {
  readonly settings: SettingsController
  readonly t: Translate
}): ReactElement | null {
  const { settings, t } = props
  const snapshot = useSyncExternalStore(settings.subscribe, settings.getSnapshot)
  const [writing, setWriting] = useState(false)
  const [failed, setFailed] = useState(false)
  const available = snapshot.status === 'ready' && snapshot.writable
  if (snapshot.status !== 'ready' && snapshot.status !== 'loading') return null
  return (
    <span
      className="dm-segmented"
      role="group"
      aria-label={t('surface.label')}
      data-documd-surface-toggle
      title={available ? t('surface.toggleHelp') : t('surface.readonly')}
    >
      <span className="dm-segmented-label">{t('surface.label')}</span>
      {RENDER_SURFACES.map((surface) => (
        <button
          key={surface}
          type="button"
          className="dm-segment"
          aria-pressed={snapshot.values.surface === surface}
          disabled={!available || writing}
          onClick={() => {
            setWriting(true)
            setFailed(false)
            void settings.set('surface', surface).then((ok) => {
              setWriting(false)
              setFailed(!ok)
            })
          }}
        >
          {surfaceLabel(t, surface)}
        </button>
      ))}
      {writing && <span className="dm-segmented-status">{t('surface.writing')}</span>}
      {failed && <span className="dm-segmented-status dm-segmented-status-failed" data-documd-surface-failed>
        {t('surface.writeFailed')}
      </span>}
    </span>
  )
}

/**
 * The configuration form of the plugin.
 * @param props - the page view, copy, the settings hook and the write action.
 * @returns the one-line summary or the form.
 */
export function SettingsCard(props: SettingsCardProps): ReactElement | null {
  const { t, useSettings, submit } = props
  const view = props.view ?? 'page'
  const snapshot = useSettings((state) => state)
  const [draft, setDraft] = useState<SettingsValues>(snapshot.values)
  const [status, setStatus] = useState<SaveStatus>('idle')

  // The accepted values are the source of truth: re-seed after a save, and
  // after any other editor's write (the host fences concurrent edits by revision).
  useEffect(() => {
    setDraft(snapshot.values)
  }, [snapshot.values])

  const dirty = (Object.keys(draft) as SettingsField[]).some(
    (field) => JSON.stringify(draft[field]) !== JSON.stringify(snapshot.values[field]),
  )
  const canWrite = snapshot.status === 'ready' && snapshot.writable

  const save = (): void => {
    if (!canWrite || !dirty) return
    setStatus('saving')
    const ops = buildSettingsOps(draft, snapshot.values, DEFAULTS)
    void submit(ops, snapshot.revision).then((ok) => {
      setStatus(ok ? 'saved' : 'failed')
    })
  }

  if (view === 'summary') {
    return (
      <p className="dm-settings-summary" data-documd-settings-summary>
        {t('settings.summary', {
          surface: surfaceLabel(t, snapshot.values.surface),
          mode: modeLabel(t, snapshot.values.mode),
        })}
      </p>
    )
  }

  if (snapshot.status === 'loading') {
    return <p className="dm-settings-status">{t('settings.loading')}</p>
  }
  if (snapshot.status !== 'ready') {
    return <p className="dm-settings-status" data-documd-settings-unavailable>{t('settings.unavailable')}</p>
  }

  const set = <K extends SettingsField>(field: K, value: SettingsValues[K]): void => {
    setStatus('idle')
    setDraft((current) => ({ ...current, [field]: value }))
  }

  const tag = (field: SettingsField): ReactElement => (
    <span className={snapshot.overridden[field] ? 'dm-tag dm-tag-overridden' : 'dm-tag'} title={t('settings.inherited')}>
      {snapshot.overridden[field] ? t('settings.overridden') : t('settings.inherited')}
    </span>
  )

  const statusText = status === 'saving'
    ? t('settings.saving')
    : status === 'saved'
      ? t('settings.saved')
      : status === 'failed'
        ? t('settings.saveFailed')
        : !snapshot.writable
          ? t('surface.readonly')
          : ''

  return (
    <div className="dm-settings" data-documd-settings={view}>
      <p className="dm-settings-lead">{t('settings.where')}</p>

      <div className="dm-settings-row">
        <span className="dm-settings-label">{t('settings.surface')}{tag('surface')}</span>
        <div className="dm-segmented" role="radiogroup" aria-label={t('settings.surface')}>
          {RENDER_SURFACES.map((surface) => (
            <button
              key={surface}
              type="button"
              role="radio"
              className="dm-segment"
              aria-checked={draft.surface === surface}
              disabled={!canWrite}
              onClick={() => {
                set('surface', surface)
              }}
            >
              {surfaceLabel(t, surface)}
            </button>
          ))}
        </div>
        <p className="dm-settings-help">{t('settings.surfaceHelp')}</p>
      </div>

      <div className="dm-settings-row">
        <label className="dm-settings-label" htmlFor="documd-settings-mode">
          {t('settings.mode')}{tag('mode')}
        </label>
        <select
          id="documd-settings-mode"
          className="dm-select"
          value={draft.mode}
          disabled={!canWrite}
          onChange={(event) => {
            const mode = event.currentTarget.value as PreviewMode
            if ((PREVIEW_MODES as readonly string[]).includes(mode)) set('mode', mode)
          }}
        >
          {PREVIEW_MODES.map((mode) => (
            <option key={mode} value={mode}>{modeLabel(t, mode)}</option>
          ))}
        </select>
        <p className="dm-settings-help" data-documd-mode-help>{t(`mode.${draft.mode}Help`)}</p>
      </div>

      <div className="dm-settings-row">
        <label className="dm-settings-label" htmlFor="documd-settings-priority">
          {t('settings.priority')}{tag('priority')}
        </label>
        <select
          id="documd-settings-priority"
          className="dm-select"
          value={draft.priority}
          disabled={!canWrite || draft.mode !== 'auto'}
          onChange={(event) => {
            const priority = event.currentTarget.value as PriorityBand
            if (['extension', 'builtin', 'fallback'].includes(priority)) set('priority', priority)
          }}
        >
          {(['extension', 'builtin', 'fallback'] as const).map((priority) => (
            <option key={priority} value={priority}>{priorityLabel(t, priority)}</option>
          ))}
        </select>
        <p className="dm-settings-help">{t('settings.priorityHelp')}</p>
      </div>

      <div className="dm-settings-row">
        <label className="dm-settings-label dm-settings-check">
          <input
            type="checkbox"
            checked={draft.rememberChoice}
            disabled={!canWrite}
            onChange={(event) => {
              set('rememberChoice', event.currentTarget.checked)
            }}
          />
          {t('settings.rememberChoice')}{tag('rememberChoice')}
        </label>
        <p className="dm-settings-help">{t('settings.rememberChoiceHelp')}</p>
      </div>

      <div className="dm-settings-footer">
        <button
          type="button"
          className="dm-button dm-button-primary"
          disabled={!canWrite || !dirty || status === 'saving'}
          onClick={save}
        >
          {t('settings.save')}
        </button>
        <button
          type="button"
          className="dm-button"
          disabled={!dirty || status === 'saving'}
          onClick={() => {
            setDraft(snapshot.values)
            setStatus('idle')
          }}
        >
          {t('settings.reset')}
        </button>
        <span className="dm-settings-status" data-documd-settings-status={status}>{statusText}</span>
      </div>
    </div>
  )
}
