// What Plan suggests: a hike, or a ride or ski trail told as one, so that the same limits, order and cards
// (search/bestForDay.ts, pickHikes.ts, SuggestCards.tsx) serve every activity.

import type { RideKind, TrailKind, TrailRow } from '../../data_providers/openstreetmap/api'
import { fetchRide, fetchTrail } from '../../data_providers/openstreetmap/api'
import { fetchStage, type StageSummary } from '../../data_providers/swissmobility/api'
import { toLv95, toWgs84, type LonLat } from '../../data_providers/swisstopo/geo'
import { wayPoints, type RideWayRow, type StageWay } from '../../data_providers/ways'
import { rideColor, rideHours, rideLabel, rideOf, ridden } from '../rides/rideText'
import type { DayFit } from '../search/bestForDay'
import { stationKm } from '../search/trailFilters'
import { levelColor } from '../shared/levels'
import { KIND_LABEL, TRAIL_COLOR, trailTraits, type ListedTrail } from '../trails/trailText'

/** What an activity suggests */
export type Suggests = 'hikes' | 'rides' | 'trails'

/** sport: what it is when not a hike; its level then only says whether it's on snow. what: that in words, with its stage; traits: how it is; ratings: how hard, only what's known (its fitness and technique are stand-ins); gust: the day's highest, km/h; drawn: its line and colour, when they're known already */
export type Outing = StageSummary & { sport?: RideKind | TrailKind; what?: string; traits?: string; gust?: number; ratings?: Rating[]; drawn?: { pieces: LonLat[][]; color: string } }
/** How hard it is, with what: technique, fitness */
type Rating = [what: string, grade: string]

type Origin = { lon: number; lat: number } | null

const NONE = { route_nr: '', canton: null, fitness: 'medium', technique: 'medium' } as const

export function rideOuting(id: string, row: RideWayRow, origin: Origin): Outing | null {
  const ride = rideOf(id)
  const points = wayPoints(row)
  if (!ride || points.length < 2) return null
  const line = points.map((p) => toWgs84(p.at))
  const [lons, lats] = [line.map((p) => p[0]), line.map((p) => p[1])]
  const ends = [line[0], line[line.length - 1]]
  const away = ends.flatMap((end) => stationKm(origin, end) ?? [])
  return {
    ...NONE, id, sport: ride.kind, level: 'national', nr: ride.stage ?? 1, route_name: row.name, from_name: row.from, to_name: row.to,
    km: row.km, ascent: row.ascent, descent: row.descent, time_h: rideHours(ride.kind, row),
    bbox: [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)], ends, top_m: Math.max(...points.map((p) => p.top)),
    station_km: away.length ? Math.min(...away) : null,
    ratings: [...(row.technique ? [['technique', row.technique] as Rating] : []), ...(row.fitness ? [['fitness', row.fitness] as Rating] : [])],
    what: `${rideLabel(ride.kind)}${ride.stage === null ? '' : `, stage ${ride.stage}`}`,
  }
}

export const trailOuting = (t: ListedTrail): Outing => ({
  ...NONE, id: t.id, sport: t.kind, level: 'winter', nr: 1, route_name: t.name, from_name: '', to_name: '',
  km: t.km, ascent: t.ascent ?? 0, descent: t.descent ?? 0, time_h: t.time_h, bbox: t.bbox, ends: [t.point], top_m: t.top_m ?? null,
  station_km: t.station_km, what: KIND_LABEL[t.kind], traits: trailTraits({ ...t, difficulty: undefined }), ratings: t.difficulty && [['difficulty', t.difficulty]], gust: t.wind?.gust,
})

/** A trail's rough way, as the hikes' (ways.ts), from its sample points: its lowest and highest height for each, as no more is known */
export function trailWay({ samples, point, low_m, top_m }: Pick<TrailRow, 'samples' | 'point' | 'low_m' | 'top_m'>): StageWay | null {
  if (low_m === undefined || top_m === undefined) return null
  let before = [0, 0]
  return {
    way: (samples?.length ? samples : [point]).flatMap((p) => {
      const at = toLv95(p).map(Math.round)
      const step = [at[0] - before[0], at[1] - before[1]]
      before = at
      return [...step, low_m, top_m]
    }),
  }
}

/** A way with its heights, for its forecast: by its lowest and highest point */
export function weatherLineOf(way: StageWay): [number, number, number][] {
  const points = wayPoints(way)
  if (!points.length) return []
  const last = points[points.length - 1].at
  return [...points.map(({ at, top }): [number, number, number] => [...at, top]), [...last, Math.min(...points.map((p) => p.low))]]
}

/** Snow under a ski trail or sledge run, cm: under it, hardly any */
export const LEAST_SNOW = 10
/** Gusts on a ski trail, km/h: from here on it's no good day there */
export const STRONG_GUST = 70

/** What the hikes' limits don't know of the others: a ski trail needs snow and no strong wind, and a ride is on a route, not a trail */
export function sportFit(s: Outing, fit: DayFit, snowCm: number | null | undefined): DayFit {
  if (!s.sport) return fit
  if (rideOf(s.id)) return { ...fit, why: fit.why.replace('trail closed', 'route closed') }
  const bare = typeof snowCm === 'number' && snowCm < LEAST_SNOW // in its words already
  const windy = s.gust !== undefined && s.gust >= STRONG_GUST
  if (!bare && !windy) return fit
  return { ...fit, warning: fit.warning === 2 ? 2 : 1, why: [fit.why, windy && `gusts ${Math.round(s.gust!)} km/h`].filter(Boolean).join(' · ') }
}

export const outingColor = (s: Outing) =>
  s.drawn ? s.drawn.color : s.sport === 'ski' || s.sport === 'sledge' ? TRAIL_COLOR[s.sport] : s.sport ? rideColor(s.sport) : levelColor(s.level)

/** Its line on the map, in pieces: a ride's without what's by bus, train or lift, a ski network's branches */
export async function fetchPieces(s: Outing, signal?: AbortSignal): Promise<LonLat[][]> {
  if (s.drawn) return s.drawn.pieces
  const ride = rideOf(s.id)
  if (ride) {
    const found = await fetchRide(ride.route, signal)
    return ridden(found.stages?.find((stage) => stage.nr === ride.stage) ?? found)
  }
  if (s.sport) {
    const { geometry: g } = await fetchTrail(s.id, signal)
    return g.type === 'LineString' ? [g.coordinates] : g.coordinates
  }
  return [(await fetchStage(s.id, signal)).line.map(toWgs84)]
}

/** What's suggested, in words: "Good rides", "No open ride" */
export function suggestWords(suggests: Suggests, trailKinds: TrailKind[] = []): { many: string; one: string } {
  if (suggests === 'hikes') return { many: 'hikes', one: 'hike' }
  if (suggests === 'rides') return { many: 'rides', one: 'ride' }
  if (!trailKinds.includes('sledge')) return { many: 'ski trails', one: 'ski trail' }
  return trailKinds.includes('ski') ? { many: 'ski trails and sledge runs', one: 'trail' } : { many: 'sledge runs', one: 'sledge run' }
}

/** What one would do that day, in the warning: "Not a good day for snowshoeing" */
export function activityWord(outings: Outing[]): string {
  const all = (test: (s: Outing) => boolean) => outings.length > 0 && outings.every(test)
  if (all((s) => !!rideOf(s.id))) return all((s) => s.sport === 'skating') ? 'skating' : 'riding'
  if (all((s) => s.sport === 'sledge')) return 'sledging'
  if (all((s) => !!s.sport)) return outings.some((s) => s.sport === 'sledge') ? 'skiing or sledging' : 'cross-country skiing'
  if (all((s) => s.level === 'snowshoe')) return 'snowshoeing'
  return all((s) => s.level === 'snowshoe' || s.level === 'winter') ? 'winter hiking' : 'hiking'
}
