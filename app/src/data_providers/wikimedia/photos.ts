// Openly licensed photos along a stage, from Wikimedia Commons (geotagged files near the trail), asked by
// the browser. SchweizMobil's own photos are copyrighted (view-only on their site), so they are not used.
// Only stage coordinates (public data) go to Commons. Results are cached in IndexedDB for CACHE_DAYS.

import type { Photo } from './types'
import { locate, toLv95, type XY } from '../swisstopo/geo'
import { getOne, PHOTOS, put } from '../../storage/store'
import { track } from '../../ui/shared/activity'

const COMMONS = 'https://commons.wikimedia.org/w/api.php'
export const MAX_DISTANCE_M = 500 // from the trail
export const MAX_PHOTOS = 24
const CACHE_DAYS = 30
const THUMB_WIDTH = 800

/** The parts of a stage the search needs (from its static detail file). */
export type PhotoStage = { id: string; line: XY[]; photo_boxes: [number, number, number, number][] } // N, W, S, E

type Page = {
  title: string
  coordinates?: { lat: number; lon: number }[]
  imageinfo?: { thumburl?: string; descriptionurl: string; mime?: string; extmetadata?: Record<string, { value: string }> }[]
}

async function geosearch([north, west, south, east]: [number, number, number, number], signal?: AbortSignal): Promise<Page[]> {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    origin: '*', // anonymous CORS
    generator: 'geosearch',
    ggsnamespace: '6',
    ggslimit: '100',
    ggsbbox: [north, west, south, east].map((v) => v.toFixed(5)).join('|'),
    prop: 'imageinfo|coordinates',
    iiprop: 'url|mime|extmetadata',
    iiurlwidth: String(THUMB_WIDTH),
    iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl|ImageDescription',
  })
  const response = await track('Photos', fetch(`${COMMONS}?${params}`, { signal }))
  if (!response.ok) throw new Error(`Wikimedia Commons: ${response.status}`)
  const body = await response.json()
  return body.query?.pages ?? []
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

/** Commons metadata is HTML: strip tags and entities. */
export function plain(value: string): string {
  return value
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (all, code: string) => {
      if (code[0] === '#') return String.fromCodePoint(code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1)))
      return ENTITIES[code.toLowerCase()] ?? all
    })
    .split(/\s+/)
    .filter(Boolean)
    .join(' ')
}

/** Only photographs (JPEG) with coordinates and a known licence. */
export function toPhoto(page: Page): Photo | null {
  const info = page.imageinfo?.[0]
  const meta = info?.extmetadata ?? {}
  const coords = page.coordinates
  const licence = plain(meta.LicenseShortName?.value ?? '')
  if (!info || info.mime !== 'image/jpeg' || !coords?.length || !licence || !info.thumburl) return null
  const thumb = info.thumburl
  return {
    title: page.title.replace(/^File:/, '').replace(/\.[^.]*$/, ''),
    thumb,
    large: thumb.replace(`/${THUMB_WIDTH}px-`, `/${THUMB_WIDTH * 2}px-`),
    page: info.descriptionurl,
    lon: coords[0].lon,
    lat: coords[0].lat,
    author: plain(meta.Artist?.value ?? '') || 'unknown',
    licence,
    licence_url: meta.LicenseUrl?.value ?? null,
    description: plain(meta.ImageDescription?.value ?? '').slice(0, 200),
    position: 0,
    distance_m: 0,
  }
}

/** At most MAX_PHOTOS, evenly spread along the stage, preferring the ones closest to the trail. */
export function spread(photos: Photo[]): Photo[] {
  if (photos.length <= MAX_PHOTOS) return photos
  const bins = new Map<number, Photo>()
  for (const p of photos) {
    const b = Math.min(Math.floor(p.position * MAX_PHOTOS), MAX_PHOTOS - 1)
    const have = bins.get(b)
    if (!have || p.distance_m < have.distance_m) bins.set(b, p)
  }
  return [...bins.values()].sort((a, b) => a.position - b.position)
}

export async function findPhotos(stage: PhotoStage, signal?: AbortSignal): Promise<Photo[]> {
  const candidates = new Map<string, Page>()
  for (const box of stage.photo_boxes) {
    for (const page of await geosearch(box, signal)) if (!candidates.has(page.title)) candidates.set(page.title, page)
  }
  const located: Photo[] = []
  for (const photo of [...candidates.values()].map(toPhoto)) {
    if (!photo) continue
    const { distance, position } = locate(toLv95([photo.lon, photo.lat]), stage.line)
    if (distance <= MAX_DISTANCE_M) {
      located.push({ ...photo, distance_m: Math.round(distance), position: Math.round(position * 10000) / 10000 })
    }
  }
  return spread(located.sort((a, b) => a.position - b.position))
}

type Cached = { fetched: number; photos: Photo[] }

export const NEAR_M = 150 // a place's photos: taken at most this far from it
const NEAR_MAX = 12

/** Metres between two WGS84 points (equirectangular: fine for short distances) */
export function metres([lon1, lat1]: [number, number], [lon2, lat2]: [number, number]): number {
  const x = (lon2 - lon1) * Math.cos(((lat1 + lat2) / 2) * (Math.PI / 180))
  return Math.hypot(x, lat2 - lat1) * 111_195
}

/** One file's photo by its title ("File:…"), placed at `at` when it has no coordinates of its own */
async function filePhoto(file: string, at: [number, number], signal?: AbortSignal): Promise<Photo | null> {
  const params = new URLSearchParams({
    action: 'query',
    format: 'json',
    formatversion: '2',
    origin: '*',
    titles: file,
    prop: 'imageinfo|coordinates',
    iiprop: 'url|mime|extmetadata',
    iiurlwidth: String(THUMB_WIDTH),
    iiextmetadatafilter: 'Artist|LicenseShortName|LicenseUrl|ImageDescription',
  })
  const response = await track('Photos', fetch(`${COMMONS}?${params}`, { signal }))
  if (!response.ok) throw new Error(`Wikimedia Commons: ${response.status}`)
  const page: Page | undefined = (await response.json()).query?.pages?.[0]
  return page ? toPhoto({ ...page, coordinates: page.coordinates?.length ? page.coordinates : [{ lon: at[0], lat: at[1] }] }) : null
}

/** Photos of a place: its own (`file`) first, then those taken within NEAR_M, nearest first */
export async function findPlacePhotos(at: [number, number], file?: string, signal?: AbortSignal): Promise<Photo[]> {
  const [lon, lat] = at
  const dLat = NEAR_M / 111_195
  const dLon = dLat / Math.cos(lat * (Math.PI / 180))
  const [own, pages] = await Promise.all([
    file ? filePhoto(file, at, signal).catch(() => null) : null,
    geosearch([lat + dLat, lon - dLon, lat - dLat, lon + dLon], signal),
  ])
  const near = pages
    .map(toPhoto)
    .filter((p): p is Photo => !!p && p.title !== own?.title)
    .map((p) => ({ ...p, distance_m: Math.round(metres(at, [p.lon, p.lat])) }))
    .filter((p) => p.distance_m <= NEAR_M)
    .sort((a, b) => a.distance_m - b.distance_m)
  return [...(own ? [own] : []), ...near].slice(0, NEAR_MAX)
}

/** The same, from the cache while fresh (like a stage's) */
export async function placePhotos(at: [number, number], file?: string, signal?: AbortSignal): Promise<Photo[]> {
  const key = `place:${at[0].toFixed(5)},${at[1].toFixed(5)}`
  const cached = await getOne<Cached>(PHOTOS, key).catch(() => undefined)
  if (cached && Date.now() - cached.fetched < CACHE_DAYS * 86_400_000) return cached.photos
  try {
    const photos = await findPlacePhotos(at, file, signal)
    await put(PHOTOS, { fetched: Date.now(), photos } satisfies Cached, key).catch(() => {})
    return photos
  } catch (e) {
    if (cached && (e as Error).name !== 'AbortError') return cached.photos
    throw e
  }
}

/** Photos for a stage: from the cache while fresh, else from Commons (the stale cache if that fails). */
export async function stagePhotos(stage: PhotoStage, signal?: AbortSignal): Promise<Photo[]> {
  const cached = await getOne<Cached>(PHOTOS, stage.id).catch(() => undefined)
  if (cached && Date.now() - cached.fetched < CACHE_DAYS * 86_400_000) return cached.photos
  try {
    const photos = await findPhotos(stage, signal)
    await put(PHOTOS, { fetched: Date.now(), photos } satisfies Cached, stage.id).catch(() => {})
    return photos
  } catch (e) {
    if (cached && (e as Error).name !== 'AbortError') return cached.photos
    throw e
  }
}
