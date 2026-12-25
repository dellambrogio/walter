// Fresh snow: what fell in the 24 hours to 07:00, measured by the observers at MeteoSwiss's manual stations (~250, some
// with the SLF). Read by the browser from MeteoSwiss's open data on data.geo.admin.ch, one GeoJSON file (~260 kB) in
// the form of the snow depth's (snow.ts), cached in this browser for half an hour.

import { CACHE, getOne, put } from '../../storage/store'
import { track } from '../../ui/shared/loading'
import { getFile, snowStations } from './snow'
import type { SnowCollection } from './types'

const FILE = 'ch.meteoschweiz.messwerte-neuschnee-1d'
const CACHE_KEY = 'meteoswiss-fresh-snow'
const FRESH_MS = 30 * 60_000
/** Yesterday's measurement stays until today's comes in (some hours after 07:00); older snow isn't fresh */
export const FRESH_SNOW_MAX_AGE_MS = 36 * 3600_000

type Cached = { fetched_at: number; snow: SnowCollection }

/** The stations with a measurement of today or yesterday; their depth_cm is the fresh snow's */
export const freshSnowStations = (file: Parameters<typeof snowStations>[0]['manual'], now = Date.now()): SnowCollection =>
  snowStations({ manual: file, auto: null }, now, FRESH_SNOW_MAX_AGE_MS)

/** The stations: from this browser's cache while it's fresh, else from data.geo.admin.ch (the old ones if that fails,
 *  less those too old by now) */
export async function loadFreshSnow(signal?: AbortSignal): Promise<SnowCollection> {
  const cached = await getOne<Cached>(CACHE, CACHE_KEY).catch(() => undefined)
  if (cached && Date.now() - cached.fetched_at < FRESH_MS) return cached.snow
  try {
    const result = freshSnowStations(await track('Fresh snow', getFile(FILE, signal)))
    await put(CACHE, { fetched_at: Date.now(), snow: result } satisfies Cached, CACHE_KEY).catch(() => undefined)
    return result
  } catch (e) {
    if (!cached || (e as Error).name === 'AbortError') throw e
    const recent = cached.snow.features.filter((f) => Date.now() - Date.parse(f.properties.time) <= FRESH_SNOW_MAX_AGE_MS)
    return { ...cached.snow, features: recent }
  }
}
