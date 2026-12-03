import { describe, expect, it } from 'vitest'
import {
  ASSET_VERSION,
  NATIVE_KIND,
  UNSUPPORTED_KIND,
  VIEWER_KIND,
  isPreviewMode,
  isPriorityBand,
  renderableExtensions,
} from '../src/shared/contract.ts'
import { FALLBACK_OPTIONS, loadPreviewOptions } from '../src/client/options.ts'
import {
  CHOICE_STORAGE_KEY,
  clearChoice,
  preferenceKeyFor,
  readChoice,
  shouldReopenWith,
  writeChoice,
  type ChoiceStorage,
} from '../src/client/preferences.ts'
import { planRegistrations, wantsConversationView } from '../src/client/registration.ts'

function memoryStorage(): ChoiceStorage {
  const data = new Map<string, string>()
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  }
}

describe('planRegistrations', () => {
  const nothing = {
    viewer: false,
    native: false,
    unsupported: false,
    documentPreviews: false,
    fileAction: false,
  }

  it('registers nothing when off', () => {
    expect(planRegistrations({ ...FALLBACK_OPTIONS, mode: 'off' })).toEqual(nothing)
    expect(planRegistrations({ ...FALLBACK_OPTIONS, mode: 'off', priority: 'extension' })).toEqual(nothing)
  })

  it('manual mode only makes the viewer nameable, never the click target', () => {
    for (const priority of ['extension', 'builtin', 'fallback'] as const) {
      const plan = planRegistrations({ ...FALLBACK_OPTIONS, mode: 'manual', priority })
      // The file-tree action and the view's "open in the sidebar" name the kind.
      expect(plan.viewer).toBe('fallback')
      expect(plan.native).toBe(false)
      // The office/archive card still beats the official text dump.
      expect(plan.unsupported).toBe('builtin')
      expect(plan.documentPreviews).toBe(true)
      expect(plan.fileAction).toBe(true)
    }
  })

  it('claims renderable types in auto mode with the configured band', () => {
    const plan = planRegistrations({ ...FALLBACK_OPTIONS, mode: 'auto', priority: 'fallback' })
    expect(plan.viewer).toBe('fallback')
    expect(plan.native).toBe('fallback')
    expect(plan.unsupported).toBe('fallback')
    expect(plan.documentPreviews).toBe(true)
    expect(plan.fileAction).toBe(true)
  })

  it('keeps the unsupported card out of the extension band in auto mode', () => {
    const plan = planRegistrations({ ...FALLBACK_OPTIONS, mode: 'auto', priority: 'extension' })
    expect(plan.viewer).toBe('extension')
    expect(plan.native).toBe('extension')
    expect(plan.unsupported).toBe('builtin')
  })

  it('offers the conversation view only while documents render in it', () => {
    for (const mode of ['manual', 'auto'] as const) {
      expect(wantsConversationView({ mode, surface: 'conversation' })).toBe(true)
      // The right-column surface must not spend a place in the conversation header.
      expect(wantsConversationView({ mode, surface: 'sidebar' })).toBe(false)
    }
    expect(wantsConversationView({ mode: 'off', surface: 'conversation' })).toBe(false)
  })

  it('defaults to the conversation surface and falls back to it on garbage', async () => {
    expect(FALLBACK_OPTIONS.surface).toBe('conversation')
    const fetcher = (async () => new Response(JSON.stringify({ surface: 'float' }), { status: 200 })) as typeof fetch
    expect((await loadPreviewOptions(fetcher)).surface).toBe('conversation')
    const missing = (async () => new Response('{}', { status: 200 })) as typeof fetch
    expect((await loadPreviewOptions(missing)).surface).toBe('conversation')
    const sidebar = (async () => new Response(JSON.stringify({ surface: 'sidebar' }), { status: 200 })) as typeof fetch
    expect((await loadPreviewOptions(sidebar)).surface).toBe('sidebar')
  })
})


describe('loadPreviewOptions', () => {
  it('reads the host answer', async () => {
    const fetcher = async () => new Response(JSON.stringify({
      mode: 'auto',
      surface: 'conversation',
      priority: 'extension',
      rememberChoice: false,
      debug: true,
    }), { status: 200 })
    expect(await loadPreviewOptions(fetcher as typeof fetch)).toEqual({
      mode: 'auto',
      surface: 'conversation',
      priority: 'extension',
      rememberChoice: false,
      debug: true,
      assetVersion: ASSET_VERSION,
    })
  })

  it('reads debug as false unless the host says true', async () => {
    const fetcher = async () => new Response(JSON.stringify({ mode: 'auto' }), { status: 200 })
    expect((await loadPreviewOptions(fetcher as typeof fetch)).debug).toBe(false)
    const garbage = async () => new Response(JSON.stringify({ mode: 'auto', debug: 'yes' }), { status: 200 })
    expect((await loadPreviewOptions(garbage as typeof fetch)).debug).toBe(false)
  })

  it('falls back to "available, never claims" on garbage', async () => {
    const fetcher = async () => new Response(JSON.stringify({ mode: 'nope', priority: 7 }), { status: 200 })
    expect(await loadPreviewOptions(fetcher as typeof fetch)).toEqual(FALLBACK_OPTIONS)
  })

  it('falls back when the request fails', async () => {
    const fetcher = async () => {
      throw new Error('offline')
    }
    expect(await loadPreviewOptions(fetcher as typeof fetch)).toEqual(FALLBACK_OPTIONS)
  })

  it('falls back when fetch is unavailable', async () => {
    expect(await loadPreviewOptions(undefined)).toEqual(FALLBACK_OPTIONS)
  })
})

describe('preview-method preferences', () => {
  it('keys choices by extension', () => {
    expect(preferenceKeyFor('docs/README.MD')).toBe('.md')
    expect(preferenceKeyFor('LICENSE')).toBe('*')
  })

  it('remembers per extension and forgets independently', () => {
    const storage = memoryStorage()
    writeChoice('docs/a.md', 'text', storage)
    writeChoice('docs/b.MD', 'text', storage)
    writeChoice('src/a.ts', 'text', storage)

    expect(readChoice('docs/c.md', storage)).toBe('text')
    expect(readChoice('src/b.ts', storage)).toBe('text')
    expect(readChoice('assets/a.pdf', storage)).toBeUndefined()

    clearChoice('docs/a.md', storage)
    expect(readChoice('docs/a.md', storage)).toBeUndefined()
    expect(readChoice('src/a.ts', storage)).toBe('text')
    expect(storage.getItem(CHOICE_STORAGE_KEY)).toContain('.ts')
  })

  it('survives a corrupted store', () => {
    const storage = memoryStorage()
    storage.setItem(CHOICE_STORAGE_KEY, 'not json')
    expect(readChoice('a.md', storage)).toBeUndefined()
    expect(() => writeChoice('a.md', 'text', storage)).not.toThrow()
    expect(readChoice('a.md', storage)).toBe('text')
  })

  it('never reopens with one of this plugin’s own kinds', () => {
    expect(shouldReopenWith(VIEWER_KIND)).toBe(false)
    expect(shouldReopenWith(NATIVE_KIND)).toBe(false)
    expect(shouldReopenWith(UNSUPPORTED_KIND)).toBe(false)
    expect(shouldReopenWith('text')).toBe(true)
    expect(shouldReopenWith(undefined)).toBe(false)
    expect(shouldReopenWith('')).toBe(false)
  })
})

describe('mode and band guards', () => {
  it('accepts only known values', () => {
    expect(isPreviewMode('manual')).toBe(true)
    expect(isPreviewMode('always')).toBe(false)
    expect(isPriorityBand('extension')).toBe(true)
    expect(isPriorityBand(3)).toBe(false)
  })

  it('lists dot-less extensions for the document registry', () => {
    expect(renderableExtensions()).toContain('md')
    expect(renderableExtensions()).toContain('tsx')
    expect(renderableExtensions()).toContain('mmd')
    expect(renderableExtensions()).not.toContain('.md')
  })
})
