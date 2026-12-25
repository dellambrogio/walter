// How the map reads parts of a big file of vector tiles (stages.pmtiles, trail_lines.pmtiles), in place of the pmtiles library's own FetchSource.
//
// GitHub Pages gives every file a new ETag at each deploy (its time), and a deploy comes every few hours for the
// forecast, the file itself the same. With the library's source the hikes went missing after one:
// - Chrome asks for a new part of a file it has parts of with If-Range and the old ETag; the answer is then the whole
//   file (200), which the library takes for an error and doesn't ask again;
// - while the site's servers don't all have the new deploy yet, the ETags of two parts differ, more than once;
// - one failed first request is kept, so no hike shows until the page is reloaded.
// So here: the file's version is its size (a new export's differs), a part that comes as the whole file is asked again
// past the browser's cache, and a failed request is tried again.

import { EtagMismatch, type RangeResponse, type Source } from 'pmtiles'
import { retrying } from './bundle'

// longer than the bundle's: nothing asks for the file's first part again once it has failed
const WAITS_MS = [500, 1500, 4000, 10_000, 20_000]

export class TileFileSource implements Source {
  private url: string
  private waits: readonly number[]
  private reload = false // a new file was found: the browser's cache still has parts of the old one

  constructor(url: string, waits: readonly number[] = WAITS_MS) {
    this.url = url
    this.waits = waits
  }

  getKey = () => this.url

  async getBytes(offset: number, length: number, signal?: AbortSignal, version?: string): Promise<RangeResponse> {
    const part = await retrying(() => this.ask(offset, length, signal), signal, this.waits)
    if (version && part.etag !== version) {
      this.reload = true
      throw new EtagMismatch(`${this.url}: a new file (${part.etag} bytes, was ${version})`) // the library starts over with it
    }
    return part
  }

  private async ask(offset: number, length: number, signal?: AbortSignal): Promise<RangeResponse> {
    const get = (cache: RequestCache) => fetch(this.url, { signal, cache, headers: { range: `bytes=${offset}-${offset + length - 1}` } })
    let r = await get(this.reload ? 'reload' : rangeCache())
    if (r.status === 200) {
      void r.body?.cancel().catch(() => {}) // the whole file: 17 MB and more
      r = await get('reload')
    }
    const size = r.headers.get('Content-Range')?.split('/')[1]
    if (r.status !== 206 || !size) {
      void r.body?.cancel().catch(() => {})
      throw new Error(`${this.url}: ${r.status}`)
    }
    return { data: await r.arrayBuffer(), etag: size }
  }
}

/** Chrome on Windows mixes up the parts of a file it keeps: none kept there (as the library does) */
const rangeCache = (): RequestCache => {
  const agent = globalThis.navigator?.userAgent ?? ''
  return agent.includes('Windows') && /Chrome|Chromium|Edg|OPR/.test(agent) ? 'no-store' : 'default'
}
