import fs from 'node:fs'
import http from 'node:http'
import type { AddressInfo } from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { createRoutes, type RoutesOptions } from '../src/host/routes.ts'
import {
  MissingFileError,
  OutsideWorkspaceError,
  WorkspacePaths,
  parseRange,
} from '../src/host/paths.ts'
import { TokenStore } from '../src/host/tokens.ts'
import { ASSET_VERSION, formatFileAddress } from '../src/shared/contract.ts'

let sandbox = ''
let root = ''
let outsideFile = ''
let viewerRoot = ''

beforeAll(() => {
  sandbox = fs.mkdtempSync(path.join(os.tmpdir(), 'documd-test-'))
  root = path.join(sandbox, 'workspace')
  viewerRoot = path.join(sandbox, 'viewer')
  const outside = path.join(sandbox, 'outside')
  for (const dir of [path.join(root, 'docs'), viewerRoot, outside]) {
    fs.mkdirSync(dir, { recursive: true })
  }
  fs.writeFileSync(path.join(root, 'docs', 'a.md'), '# hello\n\nbody\n')
  fs.writeFileSync(path.join(root, 'docs', 'pixel.svg'), '<svg xmlns="http://www.w3.org/2000/svg"></svg>\n')
  outsideFile = path.join(outside, 'secret.md')
  fs.writeFileSync(outsideFile, '# secret\n')
  fs.writeFileSync(path.join(viewerRoot, 'index.html'), '<!doctype html><title>viewer</title>')
})

afterAll(() => {
  fs.rmSync(sandbox, { recursive: true, force: true })
})

describe('WorkspacePaths', () => {
  const paths = () => new WorkspacePaths(() => root)

  it('resolves a workspace-relative file', async () => {
    const resolved = await paths().resolve('docs/a.md')
    expect(resolved.displayPath).toBe('docs/a.md')
    expect(resolved.size).toBeGreaterThan(0)
  })

  it('refuses parent traversal before touching the disk', async () => {
    await expect(paths().resolve('../outside/secret.md')).rejects.toBeInstanceOf(OutsideWorkspaceError)
  })

  it('refuses an absolute path outside the root', async () => {
    await expect(paths().resolve(outsideFile)).rejects.toBeInstanceOf(OutsideWorkspaceError)
  })

  it('reports a missing file', async () => {
    await expect(paths().resolve('docs/nope.md')).rejects.toBeInstanceOf(MissingFileError)
    await expect(paths().resolve('')).rejects.toBeInstanceOf(MissingFileError)
  })

  it('refuses a directory', async () => {
    await expect(paths().resolve('docs')).rejects.toBeInstanceOf(MissingFileError)
  })
})

describe('WorkspacePaths equivalence rules', () => {
  const paths = () => new WorkspacePaths(() => root)
  const LIVE = { scope: 'session', sessionId: 'live' } as const
  const sessionRoots = (request: { scope: string; sessionId?: string }) =>
    (request.scope === 'session' && request.sessionId === 'live' ? [root] : [])

  beforeAll(() => {
    fs.writeFileSync(path.join(root, 'docs', '中文 空格.md'), '# 中文\n')
  })

  it('uses the session workspace for a session address', async () => {
    const scoped = new WorkspacePaths(() => '', sessionRoots)
    const resolved = await scoped.resolve('docs/中文 空格.md', LIVE)
    expect(resolved.displayPath).toBe('docs/中文 空格.md')
    await expect(scoped.roots(LIVE)).resolves.toEqual([path.resolve(root)])
  })

  it('does not leak the session root to another session', async () => {
    const scoped = new WorkspacePaths(() => '', sessionRoots)
    await expect(scoped.resolve('docs/a.md', { scope: 'session', sessionId: 'other' })).rejects.toBeInstanceOf(MissingFileError)
    // The same file without any session is not looked up in that workspace.
    await expect(scoped.resolve('docs/a.md')).rejects.toBeInstanceOf(MissingFileError)
  })

  it('accepts either separator', async () => {
    await expect(paths().resolve('docs\\a.md')).resolves.toBeDefined()
    await expect(paths().resolve('docs/a.md')).resolves.toBeDefined()
  })

  it('normalizes dot segments instead of trusting the string', async () => {
    const resolved = await paths().resolve('docs/../docs/a.md')
    expect(resolved.displayPath).toBe('docs/../docs/a.md')
  })

  it('treats drive letters as case-insensitive', async () => {
    if (process.platform !== 'win32') return
    const upper = path.resolve(root).toUpperCase()
    const insensitive = new WorkspacePaths(() => upper)
    await expect(insensitive.resolve('docs/a.md')).resolves.toBeDefined()
  })

  it('contains an absolute path under the session root', async () => {
    const scoped = new WorkspacePaths(() => '', sessionRoots)
    const absolute = path.join(root, 'docs', 'a.md')
    await expect(scoped.resolve(absolute, LIVE)).resolves.toBeDefined()
  })

  it('keeps the fence for absolute paths outside every root', async () => {
    await expect(paths().resolve(outsideFile)).rejects.toBeInstanceOf(OutsideWorkspaceError)
  })

  it('follows a workspace reached through a junction', async () => {
    if (process.platform !== 'win32') return
    const link = path.join(sandbox, 'workspace-link')
    try {
      fs.symlinkSync(root, link, 'junction')
    } catch {
      // Some Windows hosts refuse junction creation without developer mode.
      return
    }
    if (!fs.existsSync(link)) return
    const linked = new WorkspacePaths(() => link)
    const resolved = await linked.resolve('docs/a.md')
    expect(resolved.realPath.startsWith(path.resolve(root))).toBe(true)
  })
})

describe('TokenStore', () => {
  it('issues, resolves and revokes', () => {
    const store = new TokenStore()
    const record = store.issue('docs/a.md', 'a.md', 60_000)
    expect(store.get(record.token)?.path).toBe('docs/a.md')
    expect(store.revoke(record.token)).toBe(true)
    expect(store.get(record.token)).toBeUndefined()
  })

  it('expires', () => {
    vi.useFakeTimers()
    try {
      const store = new TokenStore()
      const record = store.issue('docs/a.md', 'a.md', 1_000)
      vi.advanceTimersByTime(2_000)
      expect(store.get(record.token)).toBeUndefined()
    } finally {
      vi.useRealTimers()
    }
  })

  it('ignores empty and unknown tokens', () => {
    const store = new TokenStore()
    expect(store.get('')).toBeUndefined()
    expect(store.get('nope')).toBeUndefined()
    expect(store.revoke('nope')).toBe(false)
  })
})

describe('parseRange', () => {
  it('understands the common forms', () => {
    expect(parseRange('bytes=0-3', 10)).toEqual({ start: 0, end: 3 })
    expect(parseRange('bytes=5-', 10)).toEqual({ start: 5, end: 9 })
    expect(parseRange('bytes=-2', 10)).toEqual({ start: 8, end: 9 })
  })

  it('ignores unusable headers', () => {
    expect(parseRange(undefined, 10)).toBeUndefined()
    expect(parseRange('bytes=-', 10)).toBeUndefined()
    expect(parseRange('bytes=9-2', 10)).toBeUndefined()
    expect(parseRange('items=0-1', 10)).toBeUndefined()
  })
})

describe('createRoutes over HTTP', () => {
  let server: http.Server
  let base = ''
  let tokens: TokenStore

  beforeAll(async () => {
    const options: RoutesOptions = {
      viewerRoot,
      // Empty on purpose: files must resolve through `rootFor` (dsh's
      // `session.header.cwd`), not through a config default.
      workspaceRoot: () => '',
      rootFor: (request) => (request.sessionId === 's1' ? [root] : []),
      maxPreviewBytes: () => 1024 * 1024,
      tokenTtlMs: () => 60_000,
      themeId: () => 'auto',
      mode: () => 'manual',
      surface: () => 'conversation',
      priority: () => 'builtin',
      rememberChoice: () => true,
      debug: () => true,
      log: () => {},
    }
    const routes = createRoutes(options)
    tokens = routes.tokens
    server = http.createServer((req, res) => {
      void routes.handle(req, res)
    })
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  })

  afterAll(async () => {
    await new Promise<void>((resolve) => server.close(() => resolve()))
  })

  const issue = async (address: string, init?: RequestInit) => fetch(`${base}/docu-preview/api/session`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ address, dark: false }),
    ...init,
  })

  it('serves the viewer index as static files', async () => {
    const response = await fetch(`${base}/docu-preview/viewer/index.html`)
    expect(response.status).toBe(200)
    expect(await response.text()).toContain('<title>viewer</title>')
  })

  it('serves the versioned viewer subtree with immutable caching + ETag', async () => {
    const url = `${base}/docu-preview/viewer/${ASSET_VERSION}/index.html`
    const response = await fetch(url)
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toContain('immutable')
    expect(response.headers.get('cache-control')).toContain('max-age=31536000')

    const etag = response.headers.get('etag')
    expect(etag).toBeTruthy()
    const revalidated = await fetch(url, { headers: { 'if-none-match': etag ?? '' } })
    expect(revalidated.status).toBe(304)
    expect(revalidated.headers.get('etag')).toBe(etag)
  })

  it('treats a viewer path pinned to another version as stale', async () => {
    const response = await fetch(`${base}/docu-preview/viewer/0.0.1/index.html`)
    expect(response.status).toBe(404)
    expect((await response.json() as { error: string }).error).toBe('stale_asset')
  })

  it('keeps the unversioned viewer index out of long-lived caches', async () => {
    const response = await fetch(`${base}/docu-preview/viewer/index.html`)
    expect(response.headers.get('cache-control')).toBe('no-cache')
  })

  it('reports the asset version to the client', async () => {
    const response = await fetch(`${base}/docu-preview/api/options`)
    const body = (await response.json()) as { assetVersion?: string }
    expect(body.assetVersion).toBe(ASSET_VERSION)
  })

  it('gives a persistent frame a token that outlives the preview default', async () => {
    const address = 'dsh-resource://file/session/s1/docs/a.md'
    const post = async (body: Record<string, unknown>) => {
      const response = await fetch(`${base}/docu-preview/api/session`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ address, dark: false, ...body }),
      })
      expect(response.status).toBe(200)
      return (await response.json()) as { token: string; expiresAt: number }
    }
    const before = Date.now()
    const tab = await post({})
    const frame = await post({ frame: true })
    // A tab's token lives for the configured minute; a view's frame stays for hours.
    expect(tab.expiresAt - before).toBeGreaterThanOrEqual(60_000)
    expect(tab.expiresAt - before).toBeLessThan(65_000)
    expect(frame.expiresAt - before).toBeGreaterThanOrEqual(6 * 60 * 60 * 1000)
    expect(frame.expiresAt - before).toBeLessThan(6 * 60 * 60 * 1000 + 5_000)
  })

  it('keeps the last timing reports for diagnostics', async () => {
    const response = await fetch(`${base}/docu-preview/api/metrics`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin: base },
      body: JSON.stringify({ kind: 'open', timeline: { total: 12.3 } }),
    })
    expect(response.status).toBe(200)
    const body = (await response.json()) as { ok: boolean; kept: number }
    expect(body.ok).toBe(true)
    expect(body.kept).toBeGreaterThan(0)
  })

  it('does not serve an encoded path that escapes the viewer root', async () => {
    const response = await fetch(`${base}/docu-preview/viewer/%2e%2e%2f%2e%2e%2fpackage.json`)
    expect(response.status).toBe(404)
  })

  it('issues a session for a workspace file', async () => {
    const response = await issue('dsh-resource://file/session/s1/docs/a.md')
    expect(response.status).toBe(200)
    const body = (await response.json()) as { token: string; category: string; path: string }
    expect(body.category).toBe('viewer')
    expect(body.path).toBe('docs/a.md')
    expect(tokens.get(body.token)).toBeDefined()
  })

  it('refuses an address it cannot parse', async () => {
    const response = await issue('https://example.com/a.md')
    expect(response.status).toBe(400)
  })

  it('refuses a file outside the workspace root', async () => {
    const address = formatFileAddress('dsh-resource://file/absolute/C:/x', outsideFile)
    expect(address).toBeDefined()
    const response = await issue(address ?? '')
    expect(response.status).toBe(403)
  })

  it('names the roots it checked when it refuses a file', async () => {
    const address = formatFileAddress('dsh-resource://file/absolute/C:/x', outsideFile)
    const response = await issue(address ?? '')
    expect(response.status).toBe(403)
    const body = (await response.json()) as { error: string; roots: string[] }
    expect(body.error).toBe('outside_workspace')
    expect(Array.isArray(body.roots)).toBe(true)
  })

  it('authorizes a session-less absolute address through the session hint', async () => {
    const address = formatFileAddress('dsh-resource://file/absolute/C:/x', path.join(root, 'docs', 'a.md')) ?? ''
    // Without the hint nothing vouches for the file: the deployment roots decide.
    const anonymous = await issue(address)
    expect(anonymous.status).toBe(403)

    const response = await issue(address, { body: JSON.stringify({ address, dark: false, sessionId: 's1' }) })
    expect(response.status).toBe(200)
    const body = (await response.json()) as { token: string; path: string; category: string }
    expect(body.category).toBe('viewer')
    expect(tokens.get(body.token)?.scope).toEqual({ scope: 'absolute', sessionId: 's1' })
    // Later reads through the token use the same roots.
    const file = await fetch(`${base}/docu-preview/api/file?token=${body.token}`)
    expect(file.status).toBe(200)
  })

  it('refuses a cross-origin token request', async () => {
    const response = await issue('dsh-resource://file/session/s1/docs/a.md', {
      headers: { 'content-type': 'application/json', origin: 'https://evil.example' },
    })
    expect(response.status).toBe(403)
  })

  it('reads the document behind the token', async () => {
    const issued = (await (await issue('dsh-resource://file/session/s1/docs/a.md')).json()) as { token: string }
    const response = await fetch(`${base}/docu-preview/api/file?token=${issued.token}`)
    expect(response.status).toBe(200)
    const body = (await response.json()) as { content: string; encoding: string }
    expect(body.encoding).toBe('utf8')
    expect(body.content).toContain('# hello')
  })

  it('rejects an unknown token', async () => {
    const response = await fetch(`${base}/docu-preview/api/file?token=deadbeef`)
    expect(response.status).toBe(401)
  })

  it('serves relative assets with Range support', async () => {
    const issued = (await (await issue('dsh-resource://file/session/s1/docs/a.md')).json()) as { token: string }
    const asset = `${base}/docu-preview/api/asset/${issued.token}/docs/pixel.svg`
    const full = await fetch(asset)
    expect(full.status).toBe(200)
    expect(full.headers.get('content-type')).toBe('image/svg+xml')

    const partial = await fetch(asset, { headers: { range: 'bytes=0-3' } })
    expect(partial.status).toBe(206)
    expect(partial.headers.get('content-range')).toMatch(/^bytes 0-3\//)
  })

  it('refuses an asset without a token', async () => {
    const response = await fetch(`${base}/docu-preview/api/asset/docs/pixel.svg`)
    expect(response.status).toBe(401)
  })

  it('resolves the theme for light and dark', async () => {
    const light = (await (await fetch(`${base}/docu-preview/api/theme?dark=0`)).json()) as { themeId: string }
    const dark = (await (await fetch(`${base}/docu-preview/api/theme?dark=1`)).json()) as { themeId: string }
    expect(light.themeId).toBe('vscode')
    expect(dark.themeId).toBe('vscode-dark')
  })

  it('revokes a token on DELETE', async () => {
    const issued = (await (await issue('dsh-resource://file/session/s1/docs/a.md')).json()) as { token: string }
    const revoked = await fetch(`${base}/docu-preview/api/session?token=${issued.token}`, { method: 'DELETE' })
    expect(revoked.status).toBe(200)
    expect(tokens.get(issued.token)).toBeUndefined()
  })

  it('answers unknown routes with a JSON 404', async () => {
    const response = await fetch(`${base}/docu-preview/api/nope`)
    expect(response.status).toBe(404)
    expect(((await response.json()) as { error: string }).error).toBe('not_found')
  })

  it('reports the options the client registers with', async () => {
    const response = await fetch(`${base}/docu-preview/api/options`)
    expect(response.status).toBe(200)
    expect(await response.json()).toEqual({
      mode: 'manual',
      surface: 'conversation',
      priority: 'builtin',
      rememberChoice: true,
      debug: true,
      assetVersion: ASSET_VERSION,
    })
  })

  it('keeps the client trace and reads it back only while debugging', async () => {
    const post = (event: string, detail: unknown, headers: Record<string, string> = { 'content-type': 'application/json' }) =>
      fetch(`${base}/docu-preview/api/client-log`, { method: 'POST', headers, body: JSON.stringify({ event, detail }) })
    expect((await post('client.apply', { seq: 1 })).status).toBe(200)
    expect((await post('client.open', { address: 'dsh-resource://file/session/s1/a.md'.repeat(40), fn: undefined })).status).toBe(200)
    expect((await post('x'.repeat(200), null)).status).toBe(200)
    expect((await post('client.apply', {}, { origin: 'http://evil.example' })).status).toBe(403)
    expect((await fetch(`${base}/docu-preview/api/client-log`, { method: 'DELETE' })).status).toBe(405)

    const read = await fetch(`${base}/docu-preview/api/client-log`)
    expect(read.status).toBe(200)
    const body = (await read.json()) as { events: Array<{ at: number; event: string; detail: unknown }>; debug: boolean }
    expect(body.debug).toBe(true)
    expect(body.events.map((event) => event.event)).toEqual(['client.apply', 'client.open', 'x'.repeat(80)])
    // The host keeps what it is given; bounding is the client's job.
    expect(body.events[1]?.detail).toEqual({ address: 'dsh-resource://file/session/s1/a.md'.repeat(40) })
  })

  it('hides the client trace while debug is off', async () => {
    const quiet = createRoutes({
      viewerRoot,
      workspaceRoot: () => '',
      rootFor: () => [],
      maxPreviewBytes: () => 1024,
      tokenTtlMs: () => 60_000,
      themeId: () => 'auto',
      mode: () => 'manual',
      surface: () => 'sidebar',
      priority: () => 'builtin',
      rememberChoice: () => true,
      debug: () => false,
      log: () => undefined,
    })
    const server = http.createServer((req, res) => void quiet.handle(req, res))
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
    const { port } = server.address() as AddressInfo
    try {
      const response = await fetch(`http://127.0.0.1:${port}/docu-preview/api/client-log`)
      expect(response.status).toBe(404)
      expect(((await response.json()) as { error: string }).error).toBe('not_found')
    } finally {
      await new Promise<void>((resolve) => server.close(() => resolve()))
      quiet.tokens.clear()
    }
  })

  it('exposes the resolve chain for the real address shape', async () => {
    const address = 'dsh-resource://file/session/s1/docs/a.md'
    const response = await fetch(`${base}/docu-preview/api/diagnostics?address=${encodeURIComponent(address)}`)
    expect(response.status).toBe(200)
    const body = (await response.json()) as {
      outcome: string
      sessionId: string
      roots: string[]
      trace: { candidate: string; contained?: boolean; stat?: string }[]
    }
    expect(body.outcome).toBe('resolved')
    expect(body.sessionId).toBe('s1')
    expect(body.roots).toEqual([path.resolve(root)])
    expect(body.trace[0]?.stat).toBe('file')
    expect(body.trace[0]?.contained).toBe(true)
  })

  it('resolves an absolute address in diagnostics with the session hint', async () => {
    const address = formatFileAddress('dsh-resource://file/absolute/C:/x', path.join(root, 'docs', 'a.md')) ?? ''
    const query = `address=${encodeURIComponent(address)}&session=s1`
    const body = (await (await fetch(`${base}/docu-preview/api/diagnostics?${query}`)).json()) as {
      outcome: string
      scope: string
      sessionId: string
      roots: string[]
    }
    expect(body.outcome).toBe('resolved')
    expect(body.scope).toBe('absolute')
    expect(body.sessionId).toBe('s1')
    expect(body.roots).toEqual([path.resolve(root)])
  })

  it('classifies an out-of-workspace address as outside in diagnostics', async () => {
    const address = formatFileAddress('dsh-resource://file/absolute/C:/x', outsideFile) ?? ''
    const response = await fetch(`${base}/docu-preview/api/diagnostics?address=${encodeURIComponent(address)}`)
    const body = (await response.json()) as { outcome: string }
    expect(body.outcome).toBe('outside')
  })
})
