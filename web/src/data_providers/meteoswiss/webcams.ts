// The MeteoSwiss weather cameras (~36, mostly along the flight paths and on passes), read by the browser from
// MeteoSwiss's open data on data.geo.admin.ch (one GeoJSON, ~40 kB), cached in this browser for a day.
//
// Each camera is a Roundshot 360° panorama, renewed every 10 minutes; the file only links to it (in an HTML
// description), so we keep the Roundshot id and build the image links ourselves: see webcamImage.

import { CACHE, getOne, put } from '../../storage/store'
import { track } from '../../ui/shared/loading'
import { toWgs84 } from '../swisstopo/geo'
import type { WebcamCollection } from './types'

const URL = 'https://data.geo.admin.ch/ch.meteoschweiz.messnetz-webcams/ch.meteoschweiz.messnetz-webcams_en.json'
const CACHE_KEY = 'meteoswiss-webcams'
const FRESH_MS = 24 * 3600_000 // cameras rarely move
const ROUNDSHOT = 'https://backend.roundshot.com/cams'

/** A camera of the file, as much of it as we read: LV95 coordinates, an HTML description with the image */
type SourceCam = {
  id: string
  geometry: { coordinates: [number, number] }
  properties: { station_name: string; altitude?: string; description?: string }
}
type SourceFile = { features: SourceCam[] }

type Cached = { fetched_at: number; webcams: WebcamCollection }

/** The cameras of the file that have a Roundshot panorama, as WGS84 points */
export function webcams(file: SourceFile): WebcamCollection {
  const features: WebcamCollection['features'] = []
  for (const f of file.features) {
    const cam = f.properties.description?.match(/backend\.roundshot\.com\/cams\/([0-9a-f]+)/)?.[1]
    const [east, north] = f.geometry.coordinates
    if (!cam || !Number.isFinite(east) || !Number.isFinite(north)) continue
    const height = parseFloat(f.properties.altitude ?? '')
    features.push({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: toWgs84([east, north]).map((v) => Math.round(v * 1e5) / 1e5) },
      properties: { id: f.id, name: f.properties.station_name, height_m: Number.isFinite(height) ? Math.round(height) : null, cam },
    })
  }
  return { type: 'FeatureCollection', features }
}

/**
 * A camera's latest panorama: `thumbnail` is a ~990×150 strip, `default` a few thousand pixels wide.
 * `cam` is a Roundshot id, or for a crawled camera also `<name>.roundshot.com/cams/<number>` (webcams/types.ts).
 * The link redirects to the newest image; the 10-minute stamp keeps the browser from showing an old one.
 */
export function webcamImage(cam: string, size: 'thumbnail' | 'default' = 'thumbnail'): string {
  const base = cam.includes('/') ? `https://${cam}` : `${ROUNDSHOT}/${cam}`
  return `${base}/${size}?t=${Math.floor(Date.now() / 600_000)}`
}

/** When a panorama was taken, from the link its camera redirects to (…/2026-12-25-14-10-00_default.jpg),
 *  in Swiss time. The link's own time is UTC for MeteoSwiss's cameras (`utc`), Swiss time for the others:
 *  "Today, 14:10", or "24 Dec, 14:10" from an earlier day; null if the link doesn't say */
export function takenAt(link: string, utc: boolean, now = new Date()): string | null {
  let [, day, hour, minute] = link.match(/\/(\d{4}-\d{2}-\d{2})-(\d{2})-(\d{2})-\d{2}_[^/]*$/) ?? []
  if (!day) return null
  if (utc) {
    const swiss = new Date(`${day}T${hour}:${minute}:00Z`).toLocaleString('sv-SE', { timeZone: 'Europe/Zurich' }) // YYYY-MM-DD HH:MM:SS
    ;[day, hour, minute] = swiss.split(/[ :]/)
  }
  const today = now.toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' }) // YYYY-MM-DD
  const date = new Date(`${day}T12:00:00Z`)
  const year = day.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric'
  const when = day === today ? 'Today' : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year, timeZone: 'UTC' })
  return `${when}, ${hour}:${minute}`
}

/** When the panorama behind a webcamImage link was taken; null when that can't be known */
export async function webcamTaken(src: string, utc: boolean, signal?: AbortSignal): Promise<string | null> {
  try {
    const response = await fetch(src, { method: 'HEAD', signal })
    return response.ok ? takenAt(response.url, utc) : null
  } catch {
    return null
  }
}

/** The cameras: from this browser's cache while it's fresh, else from data.geo.admin.ch (the old ones if that fails) */
export async function loadWebcams(signal?: AbortSignal): Promise<WebcamCollection> {
  const cached = await getOne<Cached>(CACHE, CACHE_KEY).catch(() => undefined)
  if (cached && Date.now() - cached.fetched_at < FRESH_MS) return cached.webcams
  try {
    const result = await track('Webcams', fetch(URL, { signal }).then(async (response) => {
      if (!response.ok) throw new Error(`MeteoSwiss webcams: ${response.status}`)
      return webcams((await response.json()) as SourceFile)
    }))
    await put(CACHE, { fetched_at: Date.now(), webcams: result } satisfies Cached, CACHE_KEY).catch(() => undefined)
    return result
  } catch (e) {
    if (cached && (e as Error).name !== 'AbortError') return cached.webcams
    throw e
  }
}
