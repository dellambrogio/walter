// Names of places from the swisstopo vector base map (swissNAMES3D in its tiles): what a spot on the map is
// called, e.g. to name a drawn hike after its ends. Only tiles the map has loaded are searched, so the spot
// should be in view.

import type * as maplibregl from 'maplibre-gl'
import { distance, toLv95, type LonLat } from '../data_providers/swisstopo/geo'

const SOURCE = 'base_v1.0.0' // the vector base map's source, in swisstopo's style
const FAR_M = 1000 // with nothing in reach, the best name within this many metres

// How far a name reaches, in metres, by kind: a village names a spot well outside its centre, a hill only
// right on it. The nearest name wins after dividing its distance by its reach, so a village 1 km away beats a
// knoll 200 m away. A spot with nothing in reach takes the best name within FAR_M.
const REACH: Record<string, Record<string, number>> = {
  place: { city: 3000, town: 2000, village: 1200, hamlet: 400, isolated_dwelling: 300, locality: 300 },
  mountain_peak: { alpine_peak: 400, main_peak: 400, peak: 300, mountain_pass: 500, saddle: 300, main_hill: 200, hill: 150 },
  poi: { alpine_hut: 400, wilderness_hut: 300, mountain_hut: 300, inn: 300, railway_station: 400, observation_deck: 200 },
}

/** The best name for a spot from the map's labels, or null when there is none near enough (or not loaded) */
export function placeName(map: maplibregl.Map, point: LonLat): string | null {
  const here = toLv95(point)
  let best: { name: string; score: number } | null = null // in reach
  let far: { name: string; score: number } | null = null // within FAR_M
  for (const [sourceLayer, reach] of Object.entries(REACH)) {
    if (!map.getSource(SOURCE)) return null
    for (const f of map.querySourceFeatures(SOURCE, { sourceLayer })) {
      const p = f.properties
      const r = reach[p.subclass] ?? reach[p.class]
      const name = p.name
      if (!r || typeof name !== 'string' || !name || f.geometry.type !== 'Point') continue
      const metres = distance(here, toLv95(f.geometry.coordinates as LonLat))
      const score = metres / r
      if (score <= 1 && (!best || score < best.score)) best = { name, score }
      else if (metres <= FAR_M && (!far || score < far.score)) far = { name, score }
    }
  }
  return (best ?? far)?.name ?? null
}
