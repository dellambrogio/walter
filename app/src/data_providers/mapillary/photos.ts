// Street-level photos along a stage from Mapillary (Meta), asked by the browser with the site's client token.
// Only those taken on the trail itself and looking the way it goes are kept, one per stretch, the newest.
// Only stage coordinates (public data) go to Mapillary. Results are cached in IndexedDB for CACHE_DAYS (the
// image URLs Mapillary gives are signed and stop working after about a month).

import type { StreetPhoto } from './types'
import { toLv95, type XY } from '../swisstopo/geo'
import { getOne, PHOTOS, put } from '../../storage/store'
import { track } from '../../ui/shared/activity'

const GRAPH = 'https://graph.mapillary.com/images'
const TOKEN: string = __MAPILLARY_TOKEN__
export const ON_TRAIL_M = 30 // from the trail: GPS on a phone is good to 5-20 m
export const FACING_DEG = 60 // at most this far from the way the trail goes
export const MAX_PHOTOS = 12
const CACHE_DAYS = 7
const LIMIT = 500 // per box: a dense box with more is cut, never refused

/** The parts of a stage the search needs (from its static detail file). */
export type StreetStage = { id: string; line: XY[]; photo_boxes: [number, number, number, number][] } // N, W, S, E

export type Image = {
  id: string
  captured_at?: number
  compass_angle?: number
  computed_compass_angle?: number
  geometry?: { coordinates: [number, number] }
  computed_geometry?: { coordinates: [number, number] }
  is_pano?: boolean
  thumb_1024_url?: string
  thumb_2048_url?: string
  creator?: { username?: string }
}

const FIELDS = 'id,captured_at,compass_angle,computed_compass_angle,geometry,computed_geometry,is_pano,thumb_1024_url,thumb_2048_url,creator'

async function search([north, west, south, east]: [number, number, number, number], signal?: AbortSignal): Promise<Image[]> {
  const params = new URLSearchParams({ access_token: TOKEN, fields: FIELDS, limit: String(LIMIT), bbox: [west, south, east, north].map((v) => v.toFixed(5)).join(',') })
  const response = await track('Photos', fetch(`${GRAPH}?${params}`, { signal }))
  if (!response.ok) throw new Error(`Mapillary: ${response.status}`)
  return (await response.json()).data ?? []
}

/** Where along the line a point is nearest, how far from it, and which way the line goes there (degrees from north) */
export function nearest(point: XY, line: XY[]): { distance: number; position: number; heading: number } {
  let best = { distance: Infinity, along: 0, heading: 0 }
  let along = 0
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1]
    const [bx, by] = line[i]
    const len = Math.hypot(bx - ax, by - ay)
    const t = len ? Math.max(0, Math.min(1, ((point[0] - ax) * (bx - ax) + (point[1] - ay) * (by - ay)) / (len * len))) : 0
    const d = Math.hypot(point[0] - (ax + t * (bx - ax)), point[1] - (ay + t * (by - ay)))
    if (d < best.distance && len) best = { distance: d, along: along + t * len, heading: (Math.atan2(bx - ax, by - ay) * 180) / Math.PI }
    along += len
  }
  return { distance: best.distance, position: along ? best.along / along : 0, heading: (best.heading + 360) % 360 }
}

/** The angle between two compass directions, 0-180 */
export const turn = (a: number, b: number) => Math.abs((((a - b) % 360) + 540) % 360 - 180)

/** A photo taken on the trail, looking along it (a panorama has no one direction, so it isn't kept), or null */
export function toStreetPhoto(image: Image, line: XY[]): StreetPhoto | null {
  const at = image.computed_geometry?.coordinates ?? image.geometry?.coordinates
  const bearing = image.computed_compass_angle ?? image.compass_angle
  if (!at || bearing == null || image.is_pano || !image.thumb_1024_url || !image.captured_at) return null
  const { distance, position, heading } = nearest(toLv95(at), line)
  if (distance > ON_TRAIL_M || turn(bearing, heading) > FACING_DEG) return null
  return {
    id: image.id,
    thumb: image.thumb_1024_url,
    large: image.thumb_2048_url ?? image.thumb_1024_url,
    page: `https://www.mapillary.com/app/?pKey=${image.id}&focus=photo`,
    lon: at[0],
    lat: at[1],
    bearing: Math.round(bearing),
    taken: new Date(image.captured_at).toISOString().slice(0, 10),
    author: image.creator?.username || 'unknown',
    position: Math.round(position * 10000) / 10000,
    distance_m: Math.round(distance),
  }
}

/** At most MAX_PHOTOS, one per stretch of the stage, the newest in each */
export function spread(photos: StreetPhoto[]): StreetPhoto[] {
  const bins = new Map<number, StreetPhoto>()
  for (const p of photos) {
    const b = Math.min(Math.floor(p.position * MAX_PHOTOS), MAX_PHOTOS - 1)
    const have = bins.get(b)
    if (!have || p.taken > have.taken) bins.set(b, p)
  }
  return [...bins.values()].sort((a, b) => a.position - b.position)
}

export async function findStreetPhotos(stage: StreetStage, signal?: AbortSignal): Promise<StreetPhoto[]> {
  // All boxes at once (Mapillary takes a few seconds for each); one it can't answer (it does that with dense ones)
  // doesn't lose the others
  const boxes = await Promise.allSettled(stage.photo_boxes.map((box) => search(box, signal)))
  signal?.throwIfAborted()
  if (boxes.length && boxes.every((b) => b.status === 'rejected')) throw new Error('Mapillary not reachable')
  const seen = new Map<string, StreetPhoto>()
  for (const box of boxes) {
    if (box.status === 'rejected') continue
    for (const image of box.value) {
      const photo = !seen.has(image.id) && toStreetPhoto(image, stage.line)
      if (photo) seen.set(image.id, photo)
    }
  }
  return spread([...seen.values()])
}

type Cached = { fetched: number; photos: StreetPhoto[] }

/** Photos for a stage: from the cache while fresh, else from Mapillary (the stale cache if that fails) */
export async function stageStreetPhotos(stage: StreetStage, signal?: AbortSignal): Promise<StreetPhoto[]> {
  if (!TOKEN) return [] // a build without the token (README, Configuration): no street photos
  const key = `mapillary:${stage.id}`
  const cached = await getOne<Cached>(PHOTOS, key).catch(() => undefined)
  if (cached && Date.now() - cached.fetched < CACHE_DAYS * 86_400_000) return cached.photos
  try {
    const photos = await findStreetPhotos(stage, signal)
    await put(PHOTOS, { fetched: Date.now(), photos } satisfies Cached, key).catch(() => {})
    return photos
  } catch (e) {
    if (cached && (e as Error).name !== 'AbortError') return cached.photos
    throw e
  }
}
