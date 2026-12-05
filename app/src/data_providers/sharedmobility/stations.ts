// The Mobility car sharing stations, read by the browser from sharedmobility.ch (the Federal Office of Energy's
// open GBFS feed of all Swiss shared mobility), cached in this browser for a day. Nothing of the visitor's is sent.
//
// station_information.json holds every provider's stations (~13,000, ~3.3 MB, not compressed); we keep Mobility's
// (~1,900) as GeoJSON points. Where its cars are, not how many are free right now: that's booked in their app.

import { CACHE, getOne, put } from '../../storage/store'
import { track } from '../../ui/shared/activity'
import type { CarSharingCollection } from './types'

// The api. host: sharedmobility.ch itself sends two Access-Control-Allow-Origin values, which browsers refuse
const URL = 'https://api.sharedmobility.ch/station_information.json'
const PROVIDER = 'mobility'
const CACHE_KEY = 'sharedmobility'
const FRESH_MS = 24 * 3600_000 // stations rarely move

/** A GBFS station, as much of it as we read */
type GbfsStation = { station_id: string; name: string; lat: number; lon: number; provider_id?: string }
type GbfsStations = { data: { stations: GbfsStation[] } }

type Cached = { fetched_at: number; stations: CarSharingCollection }

/** The Mobility stations of a station_information.json */
export function mobilityStations(file: GbfsStations): CarSharingCollection {
  return {
    type: 'FeatureCollection',
    features: file.data.stations
      .filter((s) => s.provider_id === PROVIDER && Number.isFinite(s.lat) && Number.isFinite(s.lon))
      .map((s) => ({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [s.lon, s.lat] },
        properties: { id: s.station_id, name: s.name },
      })),
  }
}

/** The stations: from this browser's cache while it's fresh, else from sharedmobility.ch (the old ones if that fails) */
export async function loadStations(signal?: AbortSignal): Promise<CarSharingCollection> {
  const cached = await getOne<Cached>(CACHE, CACHE_KEY).catch(() => undefined)
  if (cached && Date.now() - cached.fetched_at < FRESH_MS) return cached.stations
  try {
    const stations = await track('Car sharing', fetch(URL, { signal }).then(async (response) => {
      if (!response.ok) throw new Error(`sharedmobility.ch: ${response.status}`)
      return mobilityStations((await response.json()) as GbfsStations)
    }))
    await put(CACHE, { fetched_at: Date.now(), stations } satisfies Cached, CACHE_KEY).catch(() => undefined)
    return stations
  } catch (e) {
    if (cached && (e as Error).name !== 'AbortError') return cached.stations
    throw e
  }
}
