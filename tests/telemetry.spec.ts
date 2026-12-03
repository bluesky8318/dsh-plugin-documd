import { afterEach, describe, expect, it, vi } from 'vitest'
import { describeError, report, safeDetail } from '../src/client/telemetry.ts'

describe('telemetry', () => {
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('clips strings, describes errors and drops what JSON cannot carry', () => {
    const long = 'x'.repeat(1000)
    const detail = safeDetail({
      text: long,
      error: new TypeError('boom'),
      fn: () => 1,
      nested: { deep: { deeper: { deepest: 'value' } } },
      list: Array.from({ length: 30 }, (_, index) => index),
    }) as Record<string, unknown>
    expect((detail.text as string).length).toBeLessThan(450)
    expect((detail.text as string).endsWith('…')).toBe(true)
    expect(detail.fn).toBeUndefined()
    expect(detail.error).toMatchObject({ name: 'TypeError', message: 'boom' })
    expect(detail.nested).toEqual({ deep: { deeper: '[object]' } })
    expect((detail.list as unknown[]).length).toBe(20)
    expect(() => JSON.stringify(detail)).not.toThrow()
    expect(safeDetail(undefined)).toBeNull()
    expect(safeDetail(Symbol('s'))).toBe('Symbol(s)')
  })

  it('describes thrown values that are not errors', () => {
    expect(describeError('plain')).toEqual({ message: 'plain' })
    expect(describeError(new RangeError('range'))).toMatchObject({ name: 'RangeError', message: 'range' })
  })

  it('posts one bounded event per report and never throws', async () => {
    const fetcher = vi.fn(async () => new Response('{}', { status: 200 }))
    vi.stubGlobal('fetch', fetcher)
    report('client.open', { address: 'dsh-resource://file/session/s1/a.md', answered: true })
    report('client.open', { circle: undefined })
    expect(fetcher).toHaveBeenCalledTimes(2)
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe('/docu-preview/api/client-log')
    expect(init.method).toBe('POST')
    expect(init.keepalive).toBe(true)
    expect(JSON.parse(String(init.body))).toEqual({
      event: 'client.open',
      detail: { seq: 1, address: 'dsh-resource://file/session/s1/a.md', answered: true },
    })

    vi.stubGlobal('fetch', () => {
      throw new Error('offline')
    })
    expect(() => report('client.any')).not.toThrow()
    vi.stubGlobal('fetch', undefined)
    expect(() => report('client.any')).not.toThrow()
  })

  it('drops events beyond the rate limit instead of flooding', () => {
    vi.useFakeTimers()
    vi.setSystemTime(5_000)
    const fetcher = vi.fn(async () => new Response('{}'))
    vi.stubGlobal('fetch', fetcher)
    for (let index = 0; index < 100; index += 1) report('client.loop', { index })
    expect(fetcher).toHaveBeenCalledTimes(60)
    vi.setSystemTime(6_500)
    report('client.loop', { index: 100 })
    expect(fetcher).toHaveBeenCalledTimes(61)
  })
})
