import { afterEach, describe, expect, it, vi } from 'vitest'
import { EtagMismatch } from 'pmtiles'
import { StageTileSource } from './tiles'

const URL = 'https://site/stages.pmtiles'
const part = (size = 100, etag = 'a') => new Response(new Uint8Array(10), { status: 206, headers: { 'Content-Range': `bytes 0-9/${size}`, ETag: etag } })

/** fetch answering these in turn; returns the cache mode of each request */
function answers(...list: (Response | Error)[]) {
  const modes: (RequestCache | undefined)[] = []
  vi.stubGlobal('fetch', async (_: string, init: RequestInit) => {
    modes.push(init.cache)
    const next = list.shift()
    if (!next || next instanceof Error) throw next ?? new Error('one request too many')
    return next
  })
  return modes
}
const source = () => new StageTileSource(URL, [0, 0])

describe('StageTileSource', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('takes a new deploy with the same file as the same version', async () => {
    answers(part(100, 'deploy 1'), part(100, 'deploy 2'))
    const s = source()
    const { etag } = await s.getBytes(0, 10)
    expect((await s.getBytes(0, 10, undefined, etag)).data.byteLength).toBe(10)
  })

  it('asks again past the cache when the whole file comes', async () => {
    const modes = answers(new Response('whole file', { status: 200 }), part())
    await source().getBytes(0, 10)
    expect(modes).toEqual(['default', 'reload'])
  })

  it('tries a failed request again, then gives up', async () => {
    answers(new Response(null, { status: 503 }), new TypeError('Failed to fetch'), part())
    expect((await source().getBytes(0, 10)).etag).toBe('100')
    answers(...[1, 2, 3].map(() => new Response(null, { status: 503 })))
    await expect(source().getBytes(0, 10)).rejects.toThrow('503')
  })

  it('stops once aborted', async () => {
    const modes = answers(new TypeError('aborted'), part())
    await expect(source().getBytes(0, 10, AbortSignal.abort())).rejects.toThrow('aborted')
    expect(modes).toHaveLength(1)
  })

  it('tells the library when the file is another one', async () => {
    const modes = answers(part(200), part(200))
    const s = source()
    await expect(s.getBytes(0, 10, undefined, '100')).rejects.toBeInstanceOf(EtagMismatch)
    await s.getBytes(0, 10)
    expect(modes).toEqual(['default', 'reload'])
  })
})
