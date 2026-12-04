/**
 * The plugin's own settings, read and written through the host's settings
 * document.
 *
 * The browser half cannot read cordis config, so the tab registrations used to
 * be planned once from `/api/options` and nothing in the UI could change them.
 * `ctx.configForms.get(<entry id>)` exposes the same config as an observable,
 * writable form (the document the Plugins page edits), so this module keeps a
 * snapshot of the four settings that matter to the client and submits edits:
 *
 *   - the `plugins.bundle.config` card on the plugin's page (full form);
 *   - the "渲染位置" toggle in the document view and the sidebar tab;
 *   - a re-plan of the registrations whenever `mode` changes.
 *
 * When the namespace is not served (a web client without the settings
 * document, or a profile that names its entry differently) the snapshot keeps
 * the values `/api/options` reported and every write reports `false`, so the
 * UI can say why a control is disabled instead of failing silently.
 *
 * @module dsh-plugin-zn-documd/client/settings
 */

import type { Context } from '@deepseek-ai/cordis'
import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client'
import {
  PLUGIN_ID,
  isPreviewMode,
  isPriorityBand,
  isRenderSurface,
  type PreviewMode,
  type PriorityBand,
  type RenderSurface,
} from '../shared/contract'

/** The four settings the client half plans with. */
export interface SettingsValues {
  readonly mode: PreviewMode
  readonly surface: RenderSurface
  readonly priority: PriorityBand
  readonly rememberChoice: boolean
}

/** The fields of {@link SettingsValues}, in form order. */
export type SettingsField = keyof SettingsValues

export const SETTINGS_FIELDS: readonly SettingsField[] = ['surface', 'mode', 'priority', 'rememberChoice']

/** What the UI reads: the accepted values plus what it may do about them. */
export interface SettingsSnapshot {
  /** `ready` once the host answered for this namespace; otherwise no writes. */
  readonly status: 'loading' | 'ready' | 'unavailable'
  /** Whether the settings document accepts writes. */
  readonly writable: boolean
  /** Revision fence of the next write. */
  readonly revision: number | undefined
  /** The accepted values (or the `/api/options` ones while not `ready`). */
  readonly values: SettingsValues
  /** Fields the user layer overrides; the others inherit the plugin defaults. */
  readonly overridden: Readonly<Record<SettingsField, boolean>>
}

/** One write operation, typed from the form's own `mutate` signature. */
export type SettingsOp = Parameters<ConfigForm<Record<string, unknown>>['mutate']>[0][number]

/** The face registrations inject: a hooks compartment plus the write action. */
export interface SettingsFace {
  readonly hooks: {
    /** The accepted snapshot; the renderer binds it as `useSettings`. */
    readonly settings: {
      getSnapshot(): SettingsSnapshot
      subscribe(listener: () => void): () => void
    }
  }
  /**
   * Submit edits atomically.
   * @param ops - the write operations.
   * @param expectedRevision - the revision the editor read.
   * @returns whether the host accepted the write.
   */
  readonly submit: (ops: readonly SettingsOp[], expectedRevision: number | undefined) => Promise<boolean>
}

/** Raw values as the host document holds them. */
type RawValues = Record<string, unknown>

function projectValues(raw: RawValues | undefined, fallback: SettingsValues): SettingsValues {
  const source = raw ?? {}
  return {
    surface: isRenderSurface(source.surface) ? source.surface : fallback.surface,
    mode: isPreviewMode(source.mode) ? source.mode : fallback.mode,
    priority: isPriorityBand(source.priority) ? source.priority : fallback.priority,
    rememberChoice: typeof source.rememberChoice === 'boolean'
      ? source.rememberChoice
      : fallback.rememberChoice,
  }
}

/** A field the user layer names is overridden; the others inherit. */
function projectOverridden(user: unknown): Record<SettingsField, boolean> {
  const raw = user && typeof user === 'object' ? (user as RawValues) : {}
  return {
    surface: 'surface' in raw,
    mode: 'mode' in raw,
    priority: 'priority' in raw,
    rememberChoice: 'rememberChoice' in raw,
  }
}

/** Compare two snapshots field by field; references may differ per read. */
export function sameSettings(a: SettingsSnapshot, b: SettingsSnapshot): boolean {
  return a.status === b.status
    && a.writable === b.writable
    && a.revision === b.revision
    && JSON.stringify(a.values) === JSON.stringify(b.values)
    && JSON.stringify(a.overridden) === JSON.stringify(b.overridden)
}

/**
 * Settings model shared by the settings card, the toggle and the re-plan.
 *
 * It owns one subscription to the host form and republishes a snapshot whose
 * reference only changes when a fact changes (the contract of a hooks source).
 */
export class SettingsController {
  private readonly form: ConfigForm<RawValues> | undefined
  private readonly fallback: SettingsValues
  private current: SettingsSnapshot
  private readonly listeners = new Set<() => void>()
  private readonly off: () => void

  constructor(form: ConfigForm<RawValues> | undefined, fallback: SettingsValues) {
    this.form = form
    this.fallback = fallback
    this.current = this.project(form?.getSnapshot())
    this.off = form?.subscribe(() => {
      const next = this.project(form.getSnapshot())
      if (sameSettings(this.current, next)) return
      this.current = next
      for (const listener of [...this.listeners]) listener()
    }) ?? (() => {})
  }

  private project(snapshot: ReturnType<ConfigForm<RawValues>['getSnapshot']> | undefined): SettingsSnapshot {
    if (!snapshot || snapshot.status !== 'ready') {
      return {
        status: snapshot?.status ?? 'unavailable',
        writable: false,
        revision: undefined,
        values: this.fallback,
        overridden: { surface: false, mode: false, priority: false, rememberChoice: false },
      }
    }
    const values = projectValues(snapshot.value, this.fallback)
    return {
      status: 'ready',
      writable: snapshot.writable,
      revision: snapshot.revision,
      values,
      overridden: projectOverridden(snapshot.user),
    }
  }

  /** @returns the current snapshot. (Bound: usable as a `useSyncExternalStore` reader.) */
  readonly getSnapshot = (): SettingsSnapshot => this.current

  /**
   * Listen for accepted changes. (Bound: usable as a `useSyncExternalStore` subscription.)
   * @param listener - called after a fact changed.
   * @returns the unsubscribe function.
   */
  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  /**
   * Write one field.
   * @param field - the setting.
   * @param value - the new value.
   * @returns whether the host accepted the write.
   */
  set<K extends SettingsField>(field: K, value: SettingsValues[K]): Promise<boolean> {
    return this.submit([{ op: 'set', path: [field], value }], this.current.revision)
  }

  /**
   * Submit edits atomically.
   * @param ops - the write operations.
   * @param expectedRevision - the revision the editor read.
   * @returns whether the host accepted the write.
   */
  async submit(ops: readonly SettingsOp[], expectedRevision: number | undefined): Promise<boolean> {
    if (!this.form) return false
    return this.form.mutate([...ops] as SettingsOp[], expectedRevision)
  }

  /** @returns the face a registration hands to its component. */
  inject(): SettingsFace {
    return {
      hooks: {
        settings: {
          getSnapshot: () => this.getSnapshot(),
          subscribe: (listener: () => void) => this.subscribe(listener),
        },
      },
      submit: (ops, expectedRevision) => this.submit(ops, expectedRevision),
    }
  }

  /** Release the host subscription (plugin unload). */
  dispose(): void {
    this.off()
    this.listeners.clear()
  }
}

/**
 * Build the controller from the plugin's settings namespace.
 *
 * The namespace is the entry id of the patch row, which the bundle ships as
 * its package name. Nothing is gated on the form: a profile that renamed the
 * row keeps working on the `/api/options` values with writes refused.
 *
 * @param ctx - client root context.
 * @param fallback - the values `/api/options` reported.
 * @returns the controller; the caller disposes it.
 */
export function createSettingsController(ctx: Context, fallback: SettingsValues): SettingsController {
  const form = ctx.configForms?.get<RawValues>(PLUGIN_ID) as ConfigForm<RawValues> | undefined
  return new SettingsController(form, fallback)
}

/**
 * Build the operations that turn `base` into `draft`, field by field.
 *
 * A field equal to the plugin's resolved default is `unset` rather than set
 * to that value, so the user layer stays minimal and later default changes
 * reach the profile.
 *
 * @param draft - the edited values.
 * @param base - the resolved values the editor started from.
 * @param defaults - the plugin's own defaults.
 * @returns the operations, possibly empty.
 */
export function buildSettingsOps(
  draft: SettingsValues,
  base: SettingsValues,
  defaults: SettingsValues,
): SettingsOp[] {
  const ops: SettingsOp[] = []
  for (const field of SETTINGS_FIELDS) {
    if (JSON.stringify(draft[field]) === JSON.stringify(base[field])) continue
    if (JSON.stringify(draft[field]) === JSON.stringify(defaults[field])) {
      ops.push({ op: 'unset', path: [field] })
    } else {
      ops.push({ op: 'set', path: [field], value: draft[field] })
    }
  }
  return ops
}
