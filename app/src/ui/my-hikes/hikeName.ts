// The name a drawn hike gets until it's given one: after its ends, "Grindelwald → Kleine Scheidegg", or
// "Grindelwald round trip" when it ends where it started (within LOOP_M), "Around Grindelwald" when both ends have
// that name but lie apart, "Hike to Grindelwald" when one end has no name

import type * as maplibregl from 'maplibre-gl'
import { placeName } from '../../basemap/placeNames'
import { nearestStop } from '../../data_providers/sbb/api'
import { distance, toLv95, type LonLat } from '../../data_providers/swisstopo/geo'

const LOOP_M = 500

/** Each end is named after the map's labels near it, else its nearest public transport stop; null without either */
export async function hikeName(map: maplibregl.Map, start: LonLat, end: LonLat, signal?: AbortSignal): Promise<string | null> {
  const name = async (point: LonLat) =>
    placeName(map, point) ?? (await nearestStop(point, signal).catch(() => null))?.name ?? null
  const [from, to] = await Promise.all([name(start), name(end)])
  if (!from || !to) return from ? `Hike from ${from}` : to ? `Hike to ${to}` : null
  if (distance(toLv95(start), toLv95(end)) <= LOOP_M) return `${from} round trip`
  return from === to ? `Around ${from}` : `${from} → ${to}`
}
