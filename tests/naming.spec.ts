import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  ASSET_VERSION,
  CONVERSATION_VIEW_ID,
  DOCUMENT_BODY_ID,
  NATIVE_KIND,
  NATIVE_TAB_ID,
  PLUGIN_ID,
  ROUTE_PREFIX,
  UNSUPPORTED_KIND,
  UNSUPPORTED_TAB_ID,
  VIEWER_KIND,
  VIEWER_TAB_ID,
} from '../src/shared/contract.ts'
import { CONVERSATION_STORAGE_PREFIX } from '../src/client/conversation-store.ts'
import { LOCALE_NAMESPACE } from '../src/client/locales.ts'
import { CHOICE_STORAGE_KEY } from '../src/client/preferences.ts'

function readJson(relative: string): Record<string, unknown> {
  return JSON.parse(readFileSync(new URL(relative, import.meta.url), 'utf8')) as Record<string, unknown>
}

describe('2.0 package naming and upgrade compatibility', () => {
  it('aligns the package, runtime id and derived registration ids', () => {
    const manifest = readJson('../package.json')
    const lock = readJson('../package-lock.json') as {
      name: string
      version: string
      packages: { '': { name: string; version: string } }
    }

    expect(manifest.name).toBe('dsh-plugin-zn-documd')
    expect(manifest.version).toBe('2.0.0')
    expect(PLUGIN_ID).toBe(manifest.name)
    expect(ASSET_VERSION).toBe(manifest.version)
    expect(lock).toMatchObject({
      name: manifest.name,
      version: manifest.version,
      packages: { '': { name: manifest.name, version: manifest.version } },
    })
    expect(VIEWER_TAB_ID).toBe('dsh-plugin-zn-documd:viewer')
    expect(NATIVE_TAB_ID).toBe('dsh-plugin-zn-documd:native')
    expect(UNSUPPORTED_TAB_ID).toBe('dsh-plugin-zn-documd:unsupported')
    expect(DOCUMENT_BODY_ID).toBe('dsh-plugin-zn-documd/viewer')
  })

  it('keeps host routes and externally referenced viewer kinds stable', () => {
    expect(ROUTE_PREFIX).toBe('/docu-preview')
    expect(VIEWER_KIND).toBe('documd')
    expect(NATIVE_KIND).toBe('documd-native')
    expect(UNSUPPORTED_KIND).toBe('documd-unsupported')
    expect(CONVERSATION_VIEW_ID).toBe('documd')
    expect(LOCALE_NAMESPACE).toBe('documd')
  })

  it('keeps all pre-rename localStorage keys stable', () => {
    expect(CHOICE_STORAGE_KEY).toBe('dsh-plugin-documd:preview-choice')
    expect(CONVERSATION_STORAGE_PREFIX).toBe('dsh.documd.conversation.')
    const viewerAdapter = readFileSync(new URL('../viewer/src/webview/api-impl.ts', import.meta.url), 'utf8')
    expect(viewerAdapter).toContain("const STORAGE_PREFIX = 'dsh-documd:';")
  })

  it('uses the Zn display title in both locales', () => {
    const zh = readJson('../locale/zh.json') as { meta: { title: string } }
    const en = readJson('../locale/en.json') as { meta: { title: string } }
    expect(zh.meta.title).toBe('Zn docu.md 预览')
    expect(en.meta.title).toBe('Zn docu.md Preview')
  })
})
