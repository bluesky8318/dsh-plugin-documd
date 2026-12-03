import { describe, expect, it, vi } from 'vitest'
import type { ConfigForm } from '@deepseek-ai/dsh-client-ui-settings/client'
import {
  SETTINGS_FIELDS,
  SettingsController,
  buildSettingsOps,
  sameSettings,
  type SettingsOp,
  type SettingsValues,
} from '../src/client/settings.ts'

type Raw = Record<string, unknown>
type FormSnapshot = ReturnType<ConfigForm<Raw>['getSnapshot']>

/** A host form under test control: the test publishes snapshots by hand. */
function fakeForm(initial: FormSnapshot): {
  form: ConfigForm<Raw>
  publish: (next: FormSnapshot) => void
  mutate: ReturnType<typeof vi.fn>
} {
  let current = initial
  const listeners = new Set<() => void>()
  const mutate = vi.fn(async () => true)
  const form = {
    getSnapshot: () => current,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    mutate,
  } as unknown as ConfigForm<Raw>
  return {
    form,
    publish: (next) => {
      current = next
      for (const listener of [...listeners]) listener()
    },
    mutate,
  }
}

const FALLBACK: SettingsValues = {
  mode: 'manual',
  surface: 'conversation',
  priority: 'builtin',
  rememberChoice: true,
}

const ready = (value: Raw, user: Raw = {}, revision = 1): FormSnapshot =>
  ({ status: 'ready', writable: true, revision, value, base: {}, user }) as FormSnapshot

describe('SettingsController', () => {
  it('runs on the /api/options values when there is no form', async () => {
    const settings = new SettingsController(undefined, FALLBACK)
    expect(settings.getSnapshot()).toMatchObject({
      status: 'unavailable',
      writable: false,
      values: FALLBACK,
      overridden: { surface: false, mode: false, priority: false, rememberChoice: false },
    })
    await expect(settings.set('surface', 'sidebar')).resolves.toBe(false)
    settings.dispose()
  })

  it('waits for the form and then merges its values over the fallback', () => {
    const { form, publish } = fakeForm({ status: 'loading' } as FormSnapshot)
    const settings = new SettingsController(form, { ...FALLBACK, priority: 'extension' })
    expect(settings.getSnapshot().status).toBe('loading')
    expect(settings.getSnapshot().values.priority).toBe('extension')

    publish(ready({ mode: 'auto', surface: 'sidebar' }, { mode: 'auto' }, 3))
    const snapshot = settings.getSnapshot()
    expect(snapshot.status).toBe('ready')
    expect(snapshot.writable).toBe(true)
    expect(snapshot.revision).toBe(3)
    // Fields the host did not name keep the host-half answer.
    expect(snapshot.values).toEqual({
      mode: 'auto',
      surface: 'sidebar',
      priority: 'extension',
      rememberChoice: true,
    })
    expect(snapshot.overridden).toEqual({
      surface: false,
      mode: true,
      priority: false,
      rememberChoice: false,
    })
    settings.dispose()
  })

  it('drops values of the wrong type back to the fallback', () => {
    const { form } = fakeForm(ready({ surface: 'float', mode: 'auto', priority: 7 }))
    const settings = new SettingsController(form, FALLBACK)
    expect(settings.getSnapshot().values).toEqual({
      mode: 'auto',
      surface: 'conversation',
      priority: 'builtin',
      rememberChoice: true,
    })
    settings.dispose()
  })

  it('notifies listeners only when a fact changed, and stops after dispose', () => {
    const { form, publish } = fakeForm(ready({ mode: 'manual' }))
    const settings = new SettingsController(form, FALLBACK)
    const listener = vi.fn()
    const unsubscribe = settings.subscribe(listener)

    // A new object with the same facts is not a change.
    publish(ready({ mode: 'manual' }))
    expect(listener).not.toHaveBeenCalled()

    publish(ready({ mode: 'auto' }))
    expect(listener).toHaveBeenCalledTimes(1)
    expect(settings.getSnapshot().values.mode).toBe('auto')

    unsubscribe()
    publish(ready({ mode: 'off' }))
    expect(listener).toHaveBeenCalledTimes(1)

    const late = vi.fn()
    settings.subscribe(late)
    settings.dispose()
    publish(ready({ mode: 'manual' }))
    expect(late).not.toHaveBeenCalled()
  })

  it('writes one field against the revision it read', async () => {
    const { form, publish, mutate } = fakeForm(ready({ mode: 'manual' }, {}, 7))
    const settings = new SettingsController(form, FALLBACK)
    await expect(settings.set('surface', 'sidebar')).resolves.toBe(true)
    expect(mutate).toHaveBeenCalledWith([{ op: 'set', path: ['surface'], value: 'sidebar' }], 7)

    publish(ready({ mode: 'manual' }, {}, 8))
    await settings.submit([{ op: 'unset', path: ['mode'] }], settings.getSnapshot().revision)
    expect(mutate).toHaveBeenLastCalledWith([{ op: 'unset', path: ['mode'] }], 8)
    settings.dispose()
  })

  it('hands out a hooks source that mirrors the controller', () => {
    const { form, publish } = fakeForm(ready({ mode: 'manual' }))
    const settings = new SettingsController(form, FALLBACK)
    const face = settings.inject()
    const listener = vi.fn()
    const unsubscribe = face.hooks.settings.subscribe(listener)
    expect(face.hooks.settings.getSnapshot()).toBe(settings.getSnapshot())
    publish(ready({ mode: 'auto' }))
    expect(listener).toHaveBeenCalledTimes(1)
    unsubscribe()
    settings.dispose()
  })
})

describe('sameSettings', () => {
  it('ignores reference changes', () => {
    const a = new SettingsController(undefined, FALLBACK).getSnapshot()
    const b = new SettingsController(undefined, { ...FALLBACK }).getSnapshot()
    expect(sameSettings(a, b)).toBe(true)
    expect(sameSettings(a, { ...b, writable: true })).toBe(false)
    expect(sameSettings(a, { ...b, revision: 2 })).toBe(false)
    expect(sameSettings(a, { ...b, values: { ...FALLBACK, mode: 'auto' } })).toBe(false)
    expect(sameSettings(a, { ...b, overridden: { ...b.overridden, mode: true } })).toBe(false)
  })
})

describe('buildSettingsOps', () => {
  const defaults: SettingsValues = { ...FALLBACK }

  it('leaves untouched fields alone', () => {
    expect(buildSettingsOps(defaults, defaults, defaults)).toEqual([])
  })

  it('sets a value that differs from the default', () => {
    const ops = buildSettingsOps(
      { ...defaults, mode: 'auto', priority: 'extension' },
      defaults,
      defaults,
    )
    expect(ops).toEqual<SettingsOp[]>([
      { op: 'set', path: ['mode'], value: 'auto' },
      { op: 'set', path: ['priority'], value: 'extension' },
    ])
  })

  it('unsets a value that returns to the default', () => {
    const base: SettingsValues = { ...defaults, mode: 'auto', surface: 'sidebar' }
    const ops = buildSettingsOps({ ...base, mode: 'manual' }, base, defaults)
    expect(ops).toEqual<SettingsOp[]>([{ op: 'unset', path: ['mode'] }])
    // `sidebar` differs from the default but did not change: no operation.
    expect(ops).toHaveLength(1)
  })

  it('emits the fields in a stable order and nothing else', () => {
    const ops = buildSettingsOps(
      { mode: 'off', surface: 'sidebar', priority: 'fallback', rememberChoice: false },
      defaults,
      defaults,
    )
    expect(ops.map((op) => op.path[0])).toEqual([...SETTINGS_FIELDS])
  })
})
