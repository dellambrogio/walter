// What a new visitor sees once the Welcome is closed: one real hike, ride or ski trail, open on the map in 3D. A good one near their
// start station; without a station, or with nothing near it, one at a famous place, another one for each visitor.

import type { LonLat } from '../../data_providers/swisstopo/geo'
import { stationKm } from '../search/trailFilters'
import type { Outing } from '../suggest/outing'

/** Hours: a day out for most */
const HOURS = [1.5, 4.5] as const
const TRAIL_H = 0.7 // a ski trail or sledge run is shorter: it's done more than once
/** Straight km from the station: about an hour's travel (search/travel.ts), else an hour and a half */
const NEAR_KM = [25, 50]
/** From November to May a hike that isn't a winter trail stays below this, m: higher up there's snow */
const SNOW_FREE_M = 1500
/** As many are tried: the first that isn't closed */
const TRIES = 6

/** Hikes at famous places, by season: ids, as the prettiest one there isn't what the scores say */
const FAMOUS_SUMMER = ['353.00', '351.00', '345.00', '186.00', '195.00', '573.00', '721.00', '113.00'] // Eiger, Mürren, Schynige Platte, Zermatt's five lakes, Aletsch, Walenpfad, Upper Engadine, Lavaux
const FAMOUS_LOW = ['113.00', '36.04', '98.06', '990.00'] // Lavaux, the Valais vineyards, Lake Lucerne, Appenzell
const FAMOUS_WINTER = ['W69343.00', 'W69315.00', 'W69340.00', 'W76843.00', 'W69296.00', 'W69207.00', 'W76489.00'] // Aletsch, Mürren, Zermatt, Muottas Muragl, Rigi, Kronberg, Arosa
/** For the rides and the ski trails: the ones nearest to one of these */
const RIDE_PLACES: LonLat[] = [[7.86, 46.68], [8.31, 47.05], [6.75, 46.49], [9.84, 46.49]] // Interlaken, Lucerne, Lavaux, St. Moritz
const SKI_PLACES: LonLat[] = [[8.25, 46.48], [9.84, 46.49], [9.85, 46.79], [8.75, 47.12]] // Goms, St. Moritz, Davos, Einsiedeln

export type FirstOuting = { outing: Outing; km: number | null } // km: from the station; null at a famous place

const snowy = (date: Date) => date.getMonth() >= 10 || date.getMonth() <= 4
const middle = ({ bbox: [w, s, e, n] }: Outing): LonLat => [(w + e) / 2, (s + n) / 2]
const awayFrom = (point: LonLat, o: Outing) => Math.min(...(o.ends.length ? o.ends : [middle(o)]).map((end) => stationKm({ lon: point[0], lat: point[1] }, end)!))

type Options = {
  outings: Outing[]
  origin: { lon: number; lat: number } | null
  views: Record<string, number> | null // the hikes' panorama scores
  date: Date
  random: number // 0 to 1: which famous one
}

/** The ones to start with, the best first */
export function firstOutings({ outings, origin, views, date, random }: Options): FirstOuting[] {
  const onSnow = (o: Outing) => o.level === 'winter' || o.level === 'snowshoe'
  const fine = outings.filter((o) =>
    o.time_h >= (o.sport === 'ski' || o.sport === 'sledge' ? TRAIL_H : HOURS[0]) && o.time_h <= HOURS[1] && o.technique !== 'difficult' && o.level !== 'snowshoe' && !('closed' in o && o.closed) && !('whole' in o && o.whole) && // a day's stage, not a long route whole
    !(o.sport === 'ski' && !o.ascent && o.route_name.startsWith('Ski trails near')) && // a network without a name of its own
    (o.sport || onSnow(o) || !snowy(date) || (o.top_m ?? 0) <= SNOW_FREE_M))
  if (origin) {
    const from: LonLat = [origin.lon, origin.lat]
    const away = fine.map((outing) => ({ outing, km: awayFrom(from, outing) })).sort((a, b) => a.km - b.km)
    for (const most of NEAR_KM) {
      const near = away.filter((a) => a.km <= most)
      // The rides and ski trails have no scores: the nearest first
      if (near.length) return near.sort((a, b) => (views?.[b.outing.id] ?? 0) - (views?.[a.outing.id] ?? 0)).slice(0, TRIES)
    }
  }
  const turned = <T,>(all: T[]): T[] => {
    const at = Math.floor(random * all.length)
    return [...all.slice(at), ...all.slice(0, at)]
  }
  const byId = new Map(outings.map((o) => [o.id, o]))
  const winter = outings.some((o) => o.level === 'winter' && !o.sport)
  const famous = turned((winter ? FAMOUS_WINTER : snowy(date) ? FAMOUS_LOW : FAMOUS_SUMMER).flatMap((id) => byId.get(id) ?? []))
  if (famous.length) return famous.slice(0, TRIES).map((outing) => ({ outing, km: null }))
  return turned(fine.some((o) => o.sport === 'ski' || o.sport === 'sledge') ? SKI_PLACES : RIDE_PLACES).flatMap((place) => {
    const [nearest] = fine.map((outing) => ({ outing, km: awayFrom(place, outing) })).sort((a, b) => a.km - b.km)
    return nearest ? [{ outing: nearest.outing, km: null }] : []
  })
}
