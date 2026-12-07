// Cast shadow tiles in a Web Worker (shadowTile.ts), so the map stays smooth while they're worked out. The terrain
// tiles stay decoded between requests (the next tile, or the next sun, mostly needs the same), up to a limit.

import { loadTiles, mercatorHeightsFrom, type Heights, type TileKey } from '../../ui/lookat/terrain'
import { SHADOW_SIZE, shadowTile, tilesFor } from './shadowTile'

export type Request = { id: number; z: number; x: number; y: number; azimuth: number; altitude: number }
export type Response = { id: number; png: ArrayBuffer } | { id: number; error: string }

const KEEP = 90 // decoded terrain tiles kept (256 KB each)
const tiles = new Map<TileKey, Heights>()

self.onmessage = async ({ data: { id, z, x, y, azimuth, altitude } }: MessageEvent<Request>) => {
  try {
    const keys = tilesFor(z, x, y, azimuth, altitude)
    await loadTiles(keys, tiles)
    const pixels = shadowTile(z, x, y, azimuth, altitude, mercatorHeightsFrom(tiles))
    // Keep the newest: a Map iterates in insertion order, so move the ones just used to the end
    for (const k of keys) {
      const t = tiles.get(k)
      if (t) {
        tiles.delete(k)
        tiles.set(k, t)
      }
    }
    for (const k of tiles.keys()) {
      if (tiles.size <= KEEP) break
      tiles.delete(k)
    }
    const canvas = new OffscreenCanvas(SHADOW_SIZE, SHADOW_SIZE)
    canvas.getContext('2d')!.putImageData(new ImageData(pixels, SHADOW_SIZE), 0, 0)
    const png = await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer()
    self.postMessage({ id, png } satisfies Response, { transfer: [png] })
  } catch (e) {
    self.postMessage({ id, error: (e as Error).message } satisfies Response)
  }
}
