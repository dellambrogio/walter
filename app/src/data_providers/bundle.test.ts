import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getJson, getOptionalJson } from './bundle'

describe('getJson', () => {
  beforeEach(() => void vi.useFakeTimers())
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('tries again after a passing failure', async () => {
    const fetch = vi.fn().mockRejectedValueOnce(new TypeError('Failed to fetch')).mockResolvedValueOnce(new Response(null, { status: 503 })).mockResolvedValueOnce(Response.json({ ok: 1 }))
    vi.stubGlobal('fetch', fetch)
    const got = getJson('passing.json')
    await vi.runAllTimersAsync()
    expect(await got).toEqual({ ok: 1 })
    expect(fetch).toHaveBeenCalledTimes(3)
  })

  it('tries again when the connection drops halfway through a file', async () => {
    const cut = new Response(new ReadableStream({ start: (c) => c.error(new TypeError('network error')) }))
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(cut).mockResolvedValueOnce(Response.json({ ok: 1 })))
    const got = getJson('cut.json')
    await vi.runAllTimersAsync()
    expect(await got).toEqual({ ok: 1 })
  })

  it('takes a missing file at its word', async () => {
    const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 404 }))
    vi.stubGlobal('fetch', fetch)
    expect(await getOptionalJson('missing.json')).toBeNull()
    expect(fetch).toHaveBeenCalledTimes(1)
  })
})
