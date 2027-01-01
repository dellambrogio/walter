// What the Plan plans: a hike, a ride or a ski trail (or sledge run), each told in the same way, so that its steps are the same for all

import { fetchLineConnections, type Connections } from '../data_providers/sbb/api'
import type { Ride, RideStage, TrailDetail } from '../data_providers/openstreetmap/api'
import { stageKey, swapStage, type StageDetail } from '../data_providers/swissmobility/api'
import { toLv95, toWgs84, type LonLat } from '../data_providers/swisstopo/geo'
import { RIDE_CLOSURES_LAYERS } from '../data_providers/geoadmin/api'
import type { TrailRoute } from '../data_providers/swisstopo/types'
import { MY_HIKES_COLOR } from '../layers/myHikes'
import { drawnEnds, stageEnds, type EndKeys } from '../storage/stopPicks'
import { rideColor, rideHours, rideOf } from '../ui/rides/rideText'
import { canSwap, swapRide } from '../ui/rides/swapRide'
import { hikeLink as drawnLink, siteLink } from '../ui/shared/deeplink'
import { levelColor, WINTER } from '../ui/shared/levels'
import type { StageWay } from '../data_providers/ways'
import type { Outing } from '../ui/suggest/outing'
import { dayEnds, TRAIL_COLOR } from '../ui/trails/trailText'
import type { DayKind } from '../ui/trip/calendar'
import type { PlanHike } from '../ui/trip/TripPlanner'
import { hikeLink } from '../ui/mobile/hikeLink'

type XY = [number, number] // LV95
type Box = [west: number, south: number, east: number, north: number]
type Picks = { start?: string; end?: string }

export type PlannedWay = {
  id: string
  key: string // the planner's, and what's open on the map goes by it too
  kind: DayKind
  mine?: boolean // one of My Hikes, drawn
  what: string // "hike", "ride", "ski trail", "sledge run"
  name: string
  outing: PlanHike // its names and figures, for the timetable's part
  color: string
  onSnow: boolean // snow is what it's for
  pieces: XY[][] // its line, a ski network's branches
  line: LonLat[] // the same in one, for what's on its way
  elevations: number[] | null // its profile, at even steps along the line; null: none
  range?: [low: number, top: number] // without a profile
  bbox: Box
  closures?: string // the map layer that has its closures, not the hiking trails'; hikes have none
  ends?: EndKeys // where a stop picked in place of the nearest is kept
  connections: (date: string, pauseMin: number, backAfter: string | null, signal: AbortSignal, picks: Picks) => Promise<Connections>
  link: (here: string, day: string) => string
  back: boolean
  swap?: () => PlannedWay // the other way round; not for a round trip, nor for what has only one way
}

const boxOf = (line: LonLat[]): Box => line.reduce<Box>(([w, s, e, n], [lon, lat]) => [Math.min(w, lon), Math.min(s, lat), Math.max(e, lon), Math.max(n, lat)], [180, 90, -180, -90])

/** Not the map's place, nor the filters; the activity, as its tabs are its own */
function linkTo(param: 'ride' | 'trail', id: string, here: string, day: string, back = false): string {
  const url = new URL(siteLink(here))
  const activity = new URLSearchParams(new URL(here).hash.slice(1)).get('activity')
  url.hash = new URLSearchParams({ ...(activity ? { activity } : {}), [param]: id, ...(back ? { rev: '1' } : {}), wxd: day }).toString()
  return url.toString()
}

export function hikeWay(stage: StageDetail): PlannedWay {
  const loop = stage.from_name === stage.to_name
  return {
    id: stage.id, key: stageKey(stage), kind: 'hike', what: 'hike', name: loop ? stage.route.name : `${stage.from_name} → ${stage.to_name}`,
    outing: { from_name: stage.from_name, to_name: stage.to_name, km: stage.km, ascent: stage.ascent, descent: stage.descent, time_h: stage.time_h },
    color: levelColor(stage.route.level), onSnow: WINTER.includes(stage.route.level),
    pieces: [stage.line], line: stage.line.map(toWgs84), elevations: stage.profile.elevations, bbox: stage.bbox,
    ends: stageEnds(stage.id, !!stage.swapped),
    connections: (date, pause, backAfter, signal, picks) => fetchLineConnections(stage.start, stage.end, stage.time_h, date, pause, backAfter, signal, { picks }),
    link: (here, day) => hikeLink(stage, here, day),
    back: !!stage.swapped, swap: loop ? undefined : () => hikeWay(swapStage(stage)),
  }
}

const SPORT = { cycling: 'Cycling', mtb: 'Mountain biking', skating: 'Skating' }

/** One of My Hikes; id null: not saved. typed: its name if it was given one, for the link */
export function drawnWay({ id, name, typed, waypoints }: { id: number | null; name: string; typed: string | null; waypoints: LonLat[] }, route: TrailRoute): PlannedWay {
  const line = route.geometry.coordinates.map(([lon, lat]): LonLat => [lon, lat])
  const [start, end] = [line[0], line[line.length - 1]]
  const called = name || 'My hike'
  return {
    id: `hike:${id ?? 'shared'}`, key: `hike:${id ?? 'shared'}`, kind: 'hike', mine: true, what: 'hike', name: called,
    outing: { from_name: called, to_name: called, km: Number(route.km.toFixed(1)), ascent: route.ascent, descent: route.descent, time_h: route.time_h, name: called },
    color: MY_HIKES_COLOR, onSnow: false, pieces: [line.map((p) => toLv95(p))], line, elevations: route.profile.elevations, bbox: route.bbox,
    ends: drawnEnds(start, end),
    connections: (date, pause, backAfter, signal, picks) => fetchLineConnections(start, end, route.time_h, date, pause, backAfter, signal, { drawn: true, picks }),
    link: (_, day) => `${drawnLink({ name: typed, waypoints })}&wxd=${day}`, back: false,
  }
}

/** A stage, or a route of one, as it's ridden: back says that it's turned round already (swapRide); null for a whole route of several days */
export function rideWay(route: string, ride: Ride, stage: RideStage | null, back = false): PlannedWay | null {
  const of = rideOf(route)
  const part = stage ?? ride
  if (!of || (!stage && ride.stages) || part.line.length < 2) return null
  const id = stage ? `${of.route}.${stage.nr}` : of.route
  const time_h = rideHours(of.kind, part)
  const { line, from, to } = part
  return {
    id, key: `ride:${id}${back ? ':back' : ''}`, kind: 'ride', what: 'ride', name: from === to || !stage ? ride.name : `${from} → ${to}`,
    outing: { from_name: from, to_name: to, km: part.km, ascent: part.ascent, descent: part.descent, time_h, activity: SPORT[of.kind], kind: 'ride' },
    color: rideColor(of.kind), onSnow: false, pieces: [line.map((p) => toLv95(p))], line, elevations: part.profile.elevations, bbox: boxOf(line),
    closures: RIDE_CLOSURES_LAYERS[of.kind],
    connections: (date, pause, backAfter, signal) => fetchLineConnections(line[0], line[line.length - 1], time_h, date, pause, backAfter, signal),
    link: (here, day) => linkTo('ride', id, here, day, back), back,
    swap: canSwap(ride, stage) ? () => rideWay(route, ...swapRide(ride, stage), !back)! : undefined,
  }
}

export function trailWay(trail: TrailDetail): PlannedWay {
  const { geometry: g, low_m, top_m } = trail
  const pieces = g.type === 'LineString' ? [g.coordinates] : g.coordinates
  const [start, end] = dayEnds(trail)
  const near = trail.stop ?? 'the trail'
  const sledge = trail.kind === 'sledge'
  return {
    id: trail.id, key: `trail:${trail.id}`, kind: trail.kind, what: sledge ? 'sledge run' : 'ski trail', name: trail.name,
    outing: { from_name: near, to_name: near, km: trail.km, ascent: trail.ascent ?? 0, descent: trail.descent ?? 0, time_h: trail.time_h, name: trail.name, activity: sledge ? 'Sledging' : 'Skiing', kind: trail.kind },
    color: TRAIL_COLOR[trail.kind], onSnow: true, pieces: pieces.map((piece) => piece.map((p) => toLv95(p))), line: pieces.flat(),
    elevations: trail.profile?.elevations ?? null, range: low_m !== undefined && top_m !== undefined ? [low_m, top_m] : undefined, bbox: trail.bbox,
    connections: (date, pause, backAfter, signal) => fetchLineConnections(start, end, trail.time_h, date, pause, backAfter, signal),
    link: (here, day) => linkTo('trail', trail.id, here, day), back: false,
  }
}

/** Its line for its forecast, which goes by its place and its highest and lowest point only: the first has the one, the rest the other */
export function weatherLine({ line, elevations, range }: Pick<PlannedWay, 'line' | 'elevations' | 'range'>): [number, number, number][] {
  const all = elevations?.length ? elevations : (range ?? [])
  if (!all.length) return []
  const [low, top] = [all.reduce((a, b) => Math.min(a, b)), all.reduce((a, b) => Math.max(a, b))]
  return line.map(([lon, lat], i) => [lon, lat, i === 0 ? top : low])
}

/** So many points tell which way it climbs */
const ROUGH_POINTS = 40

/** As what's in the lists, for the picture their cards have (suggest/HikeMap.tsx, use3d.ts); rough: its way with its heights, as the lists' */
export function wayOuting(way: PlannedWay): { outing: Outing; rough: StageWay } {
  const { outing: o, elevations } = way
  const at = way.line.map((p) => toLv95(p))
  const along = [0]
  for (let i = 1; i < at.length; i++) along.push(along[i - 1] + Math.hypot(at[i][0] - at[i - 1][0], at[i][1] - at[i - 1][1]))
  const every = Math.max(1, Math.floor(at.length / ROUGH_POINTS))
  let before = [0, 0]
  const rough = at.flatMap((p, i) => {
    if (i % every && i < at.length - 1) return []
    const height = elevations?.length ? elevations[Math.round((along[i] / (along[at.length - 1] || 1)) * (elevations.length - 1))] : 0
    const step = [p[0] - before[0], p[1] - before[1]]
    before = p
    return [...step, height, height]
  })
  return {
    outing: {
      // One of My Hikes can be drawn anew: its picture too
      id: way.mine ? `${way.id}:${o.km}:${way.bbox.join()}` : way.id, route_nr: '', canton: null, fitness: 'medium', technique: 'medium', nr: 1, route_name: way.name,
      level: way.onSnow ? 'winter' : 'national', from_name: o.from_name, to_name: o.to_name, km: o.km, ascent: o.ascent, descent: o.descent, time_h: o.time_h,
      bbox: way.bbox, ends: [way.line[0]], top_m: null, station_km: null,
      drawn: { pieces: way.pieces.map((piece) => piece.map(toWgs84)), color: way.color },
    },
    rough: { way: rough },
  }
}

/** What its shared picture (sharing/picture.ts) goes by, but for the figures */
export const wayPicture = ({ name, color, pieces, onSnow, elevations, range }: PlannedWay) => ({ title: name, color, lines: pieces, winter: onSnow, elevations, range })
