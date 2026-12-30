// The peaks' terrain work in a Web Worker, so the view keeps turning meanwhile (spec R12): for a standing point,
// first the eye's height (2 m above the highest ground within 30 m), then the peaks that can be seen from it.
// The terrain tiles stay decoded between requests (moving the points a little reuses them); a newer request
// supersedes an older one.

import { fetchPeaks } from '../../data_providers/openstreetmap/api'
import type { LngLat } from './geo'
import { heightsFrom, highestNear, loadTiles, mercatorHeightsFrom, tilesNear, type Heights, type TileKey } from './terrain'
import { EYE_ABOVE, EYE_RADIUS, spotPeaks, spotTiles, tilesNeeded, visiblePeaks, type Eye, type Seen } from './visibility'

export type Request = { id: number; from: LngLat; spots: LngLat[] }
export type Response =
  | { id: number; eye: Eye }
  | { id: number; seen: Seen[]; tiles: number; loadMs: number; computeMs: number }
  | { id: number; spots: Seen[] }
  | { id: number; error: string }

const tiles = new Map<TileKey, Heights>()
let latest = 0

self.onmessage = async ({ data: { id, from, spots } }: MessageEvent<Request>) => {
  latest = id
  const post = (r: Response) => id === latest && self.postMessage(r)
  try {
    await loadTiles(tilesNear(from, EYE_RADIUS), tiles)
    const eye: Eye = { lon: from[0], lat: from[1], height: (highestNear(from, EYE_RADIUS, heightsFrom(tiles)) ?? 0) + EYE_ABOVE }
    post({ id, eye })
    const peaks = await fetchPeaks()
    if (id !== latest) return
    const t0 = performance.now()
    const keys = tilesNeeded(eye, peaks)
    await loadTiles(keys, tiles)
    if (id !== latest) return
    const t1 = performance.now()
    const seen = visiblePeaks(eye, peaks, mercatorHeightsFrom(tiles))
    post({ id, seen, tiles: keys.size, loadMs: Math.round(t1 - t0), computeMs: Math.round(performance.now() - t1) })
    if (!spots.length) return
    // the places on the ground, after the peaks: their tiles are mostly the same ones
    await loadTiles(spotTiles(spots), tiles)
    const places = spotPeaks(spots, mercatorHeightsFrom(tiles))
    await loadTiles(tilesNeeded(eye, places), tiles)
    if (id !== latest) return
    post({ id, spots: visiblePeaks(eye, places, mercatorHeightsFrom(tiles)) })
  } catch (e) {
    post({ id, error: `Peaks: ${(e as Error).message}` })
  }
}
