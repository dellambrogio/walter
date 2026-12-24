// Preview's timeline (spec R9, R14, R15): the planned day as parts on one clock (minutes since midnight of the
// day) and one play time (ms). The ride there, the walk (and lift) to the trail, the hike with its lunch at the
// halfway time, the walk to the stop, the wait, the ride home. Without a plan, the hike alone from 09:00.
//
// Every part has its line and a time at each point, so where you are at a minute is an interpolation; the play
// time runs linearly through each part's minutes, at a pace of its own: the hike gets most of it (60–90 s),
// each ride the same 4 s whatever its length, walks the hike's pace (at most a few seconds), lunch 2 s.

import type { TripTrack } from '../../../data_providers/opentransportdata/api'
import type { Leg, Stop, Trip } from '../../../data_providers/sbb/api'
import { minutesOf } from '../../../data_providers/sbb/clock'
import type { LonLat } from '../../../data_providers/swisstopo/types'
import type { DayPlan } from '../../trip/calendar'

export type PartKind = 'ride' | 'walk' | 'hike' | 'lunch' | 'wait' | 'cut'

export type Part = {
  kind: PartKind
  label: string // what's happening, e.g. "Train to Engelberg", "Hike", "Lunch"
  coords: LonLat[]
  times: number[] // the minute at each point, never decreasing
  modes: (string | null)[] // per segment: the vehicle's mode (OJP's: "rail", "bus"…), 'walk' or 'hike'
  hikeM?: number[] // a hike part: the metres of the hike done at each point
  from: number // minutes
  to: number
  playFrom: number // ms
  playTo: number
}

export type Timeline = { day: string; parts: Part[]; start: number; end: number; duration: number; hikeM: number }

export type Moment = {
  minute: number
  at: LonLat
  part: Part
  mode: string | null // the segment's: a vehicle's mode, 'walk' or 'hike'
  hikeDone: number // metres of the hike done
}

/** The hike's line, from its start to its end; heights (metres) when known */
export type HikeLine = ([number, number] | [number, number, number])[]

export const HIKE_ONLY_START = 9 * 60
const RIDE_MS = 96000 // slow enough to follow the train or bus from just behind it (camera.ts)
const LIFT_MS = 24000
const LUNCH_MS = 2000
const WAIT_MS = 1000
const CUT_MS = 1500
const WALK_MS = { min: 800, max: 6000 }

/** At 1×: 60 s for a hike of up to 4 hours, up to 90 s for 8 hours or more */
export function hikePlayMs(movingMinutes: number): number {
  return Math.round(60_000 + 30_000 * Math.min(1, Math.max(0, (movingMinutes - 240) / 240)))
}

export function metres([lon1, lat1]: readonly number[], [lon2, lat2]: readonly number[]): number {
  const rad = Math.PI / 180
  const dLat = (lat2 - lat1) * rad
  const dLon = (lon2 - lon1) * rad
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2
  return 6_371_000 * 2 * Math.asin(Math.min(1, Math.sqrt(a)))
}

const lonLat = (p: readonly number[]): LonLat => [p[0], p[1]]

/** Times at each point from `from` to `to`, shared by distance (all at `from` on a line of no length) */
function byDistance(coords: readonly LonLat[], from: number, to: number): number[] {
  const cum = [0]
  for (let i = 1; i < coords.length; i++) cum.push(cum[i - 1] + metres(coords[i - 1], coords[i]))
  const total = cum[cum.length - 1]
  return cum.map((d) => (total > 0 ? from + ((to - from) * d) / total : from))
}

/** DIN 33466 per segment (4 km/h, 300 m/h up, 500 m/h down, the smaller half), scaled to `minutes` in all */
function hikeTimes(line: HikeLine, from: number, minutes: number): { times: number[]; cum: number[] } {
  const cum = [0]
  const cost = [0]
  for (let i = 1; i < line.length; i++) {
    const d = metres(line[i - 1], line[i])
    const dz = (line[i][2] ?? 0) - (line[i - 1][2] ?? 0)
    const flat = d / 4000
    const climb = dz > 0 ? dz / 300 : -dz / 500
    cum.push(cum[i - 1] + d)
    cost.push(cost[i - 1] + Math.max(flat, climb) + Math.min(flat, climb) / 2)
  }
  const total = cost[cost.length - 1]
  const times = cost.map((c, i) => from + minutes * (total > 0 ? c / total : i / Math.max(1, line.length - 1)))
  return { times, cum }
}

const hhmmMinutes = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5))

const RIDE_NAMES: Record<string, string> = { rail: 'Train', bus: 'Bus', tram: 'Tram', water: 'Boat', telecabin: 'Cable car', gondola: 'Gondola', chairlift: 'Chairlift', funicular: 'Funicular', lift: 'Lift' }
const rideName = (mode: string | null | undefined) => (mode && RIDE_NAMES[mode]) || 'Ride'

type Draft = Omit<Part, 'playFrom' | 'playTo'> & { ms: number }

/** One way's ride: the track's lines with the trip's leg times, or the whole ride spread by distance (R15: a cut
 *  when there's no line at all) */
function ride(trip: Trip, day: string, track: TripTrack | null, way: 'out' | 'back', to: string, fallback: LonLat | null): Draft | null {
  const from = minutesOf(trip.depart, day)
  const until = minutesOf(trip.arrive, day)
  const lines = (track?.features ?? []).filter(
    (f): f is GeoJSON.Feature<GeoJSON.LineString, (typeof f)['properties']> => f.geometry.type === 'LineString' && f.properties.way === way && !f.properties.lift,
  )
  const label = `${rideName(lines.find((f) => f.properties.kind === 'pt')?.properties.mode ?? railOf(trip.legs))} to ${to}`
  if (!lines.length) {
    if (!fallback) return null
    return { kind: 'cut', label, coords: [fallback, fallback], times: [from, until], modes: [null], from, to: until, ms: CUT_MS }
  }
  const vehicles = trip.legs.filter((l) => l.mode !== 'WALK')
  const pts = lines.filter((f) => f.properties.kind === 'pt')
  const coords: LonLat[] = []
  const times: number[] = []
  const modes: (string | null)[] = []
  const push = (c: readonly LonLat[], t: number[], mode: string | null) => {
    c.forEach((p, i) => {
      if (coords.length) modes.push(mode)
      coords.push(p)
      times.push(t[i])
    })
  }
  if (pts.length === vehicles.length) {
    // Each vehicle's line gets its leg's times; the walks between share the change's time
    let k = 0
    for (let i = 0; i < lines.length; ) {
      if (lines[i].properties.kind === 'pt') {
        const leg = vehicles[k++]
        push(lines[i].geometry.coordinates.map(lonLat), byDistance(lines[i].geometry.coordinates.map(lonLat), clock(leg.depart, from), clock(leg.arrive, from)), lines[i].properties.mode)
        i++
        continue
      }
      let j = i
      while (j < lines.length && lines[j].properties.kind !== 'pt') j++
      const start = k > 0 ? clock(vehicles[k - 1].arrive, from) : from
      const end = k < vehicles.length ? clock(vehicles[k].depart, from) : until
      const walk = lines.slice(i, j).flatMap((f) => f.geometry.coordinates.map(lonLat))
      const t = byDistance(walk, start, end)
      push(walk, t, 'walk')
      i = j
    }
  } else {
    // The lines don't match the legs: the whole ride by distance (spec, concern 1)
    const all = lines.flatMap((f) => f.geometry.coordinates.map((c) => ({ c: lonLat(c), mode: f.properties.kind === 'pt' ? f.properties.mode : 'walk' })))
    const t = byDistance(all.map((a) => a.c), from, until)
    all.forEach((a, i) => push([a.c], [t[i]], a.mode))
  }
  return { kind: 'ride', label, coords, times, modes, from, to: until, ms: RIDE_MS }
}

/** A leg's "HH:MM" as minutes of the day, after `after` (a ride past midnight) */
function clock(hhmm: string, after: number): number {
  let m = hhmmMinutes(hhmm)
  while (m < after - 12 * 60) m += 1440
  return m
}

const railOf = (legs: Leg[]) => (legs.some((l) => l.mode === 'RAIL') ? 'rail' : legs.some((l) => l.mode === 'BUS' || l.mode === 'EV') ? 'bus' : null)

/** The walk between a stop and the trail, by lift if there is one: [stop → (lift →) trail] or reversed */
function access(stop: Stop | null, trail: LonLat, from: number, to: number, toTrail: boolean, msPerMinute: number): Draft[] {
  if (to <= from && !stop?.lift) return []
  const at: LonLat | null = stop && stop.lon != null && stop.lat != null ? [stop.lon, stop.lat] : null
  const walkMs = (minutes: number) => Math.min(WALK_MS.max, Math.max(WALK_MS.min, minutes * msPerMinute))
  const walk = (a: LonLat, b: LonLat, t0: number, t1: number): Draft => ({
    kind: 'walk', label: toTrail ? 'Walk to the start' : 'Walk to the stop', coords: [a, b], times: [t0, t1], modes: ['walk'], from: t0, to: t1, ms: walkMs(t1 - t0),
  })
  if (!at) return to > from ? [walk(trail, trail, from, to)] : []
  const lift = stop?.lift
  if (!lift || lift.line.length < 2) return [toTrail ? walk(at, trail, from, to) : walk(trail, at, from, to)]
  // The stop's side of the lift is its first point; the lift's ride inside the walk's time, the rest walked
  const ride = Math.min(lift.ride_min, to - from)
  const line = toTrail ? lift.line.map(lonLat) : [...lift.line].reverse().map(lonLat)
  const bottom = lift.line[0]
  const top = lift.line[lift.line.length - 1]
  const legs = toTrail ? [metres(at, bottom), metres(top, trail)] : [metres(trail, top), metres(bottom, at)]
  const rest = to - from - ride
  const first = legs[0] + legs[1] > 0 ? (rest * legs[0]) / (legs[0] + legs[1]) : rest / 2
  const t1 = from + first
  const t2 = t1 + ride
  const liftPart: Draft = { kind: 'ride', label: `${rideName(liftMode(lift.kind))} ${lift.name}`, coords: line, times: byDistance(line, t1, t2), modes: line.slice(1).map(() => liftMode(lift.kind)), from: t1, to: t2, ms: LIFT_MS }
  return toTrail
    ? [walk(at, lonLat(bottom), from, t1), liftPart, walk(lonLat(top), trail, t2, to)]
    : [walk(trail, lonLat(top), from, t1), liftPart, walk(lonLat(bottom), at, t2, to)]
}
const liftMode = (kind: string) => ({ cable_car: 'telecabin', gondola: 'gondola', chairlift: 'chairlift' })[kind] ?? 'lift'

/** The hike, split at its halfway time for lunch when there is one */
function hike(line: HikeLine, from: number, moving: number, lunch: number, msPerMinute: number): Draft[] {
  const { times, cum } = hikeTimes(line, from, moving)
  const coords = line.map(lonLat)
  const part = (c: LonLat[], t: number[], m: number[]): Draft => ({
    kind: 'hike', label: 'Hike', coords: c, times: t, modes: c.slice(1).map(() => 'hike'), hikeM: m, from: t[0], to: t[t.length - 1], ms: (t[t.length - 1] - t[0]) * msPerMinute,
  })
  if (lunch <= 0 || coords.length < 2) return [part(coords, times, cum)]
  // Split at the halfway minute, the point between interpolated
  const half = from + moving / 2
  let i = times.findIndex((t) => t >= half)
  if (i <= 0) i = 1
  const f = times[i] > times[i - 1] ? (half - times[i - 1]) / (times[i] - times[i - 1]) : 0
  const mid: LonLat = [coords[i - 1][0] + (coords[i][0] - coords[i - 1][0]) * f, coords[i - 1][1] + (coords[i][1] - coords[i - 1][1]) * f]
  const midM = cum[i - 1] + (cum[i] - cum[i - 1]) * f
  const a = part([...coords.slice(0, i), mid], [...times.slice(0, i), half], [...cum.slice(0, i), midM])
  const shift = (t: number) => t + lunch
  const b = part([mid, ...coords.slice(i)], [half, ...times.slice(i)].map(shift), [midM, ...cum.slice(i)])
  const pause: Draft = { kind: 'lunch', label: 'Lunch', coords: [mid, mid], times: [half, half + lunch], modes: [null], hikeM: [midM, midM], from: half, to: half + lunch, ms: LUNCH_MS }
  return [a, pause, b]
}

export type TimelineInput = {
  line: HikeLine
  hikeHours: number // the hike's moving time without a plan (the panel's)
  plan: DayPlan | null
  track: TripTrack | null
  day: string // without a plan
  origin?: string // the home station's name, for the ride home's label
  hikeOnly?: boolean // a phone: the hike alone, at the plan's times (no rides, walks to the stops or waits)
}

/** The day as a timeline; null for a line of fewer than two points */
export function buildTimeline({ line, hikeHours, plan, track, day, origin, hikeOnly = false }: TimelineInput): Timeline | null {
  if (line.length < 2) return null
  const first = lonLat(line[0])
  const last = lonLat(line[line.length - 1])
  const drafts: Draft[] = []
  let hikeMs: number
  if (!plan) {
    const moving = Math.max(1, Math.round(hikeHours * 60))
    hikeMs = hikePlayMs(moving)
    drafts.push(...hike(line, HIKE_ONLY_START, moving, 0, hikeMs / moving))
  } else {
    const moving = Math.max(1, plan.hike.end - plan.hike.start - plan.hike.lunch)
    hikeMs = hikePlayMs(moving)
    const msPerMinute = hikeMs / moving
    if (hikeOnly) {
      drafts.push(...hike(line, plan.hike.start, moving, plan.hike.lunch, msPerMinute))
      return finish(drafts, plan.day)
    }
    const startStop = plan.stops?.start ?? null
    const endStop = plan.stops?.end ?? null
    const at = (s: Stop | null, or: LonLat): LonLat => (s && s.lon != null && s.lat != null ? [s.lon, s.lat] : or)
    const there = ride(plan.out, plan.day, track, 'out', plan.startStop, at(startStop, first))
    if (there) drafts.push(there)
    drafts.push(...access(startStop, first, minutesOf(plan.out.arrive, plan.day), plan.hike.start, true, msPerMinute))
    drafts.push(...hike(line, plan.hike.start, moving, plan.hike.lunch, msPerMinute))
    drafts.push(...access(endStop, last, plan.hike.end, plan.readyAt, false, msPerMinute))
    if (plan.back) {
      const leave = minutesOf(plan.back.depart, plan.day)
      const stop = at(endStop, last)
      if (leave > plan.readyAt) drafts.push({ kind: 'wait', label: `Waiting at ${plan.endStop}`, coords: [stop, stop], times: [plan.readyAt, leave], modes: [null], from: plan.readyAt, to: leave, ms: WAIT_MS })
      const home = ride(plan.back, plan.day, track, 'back', origin ?? plan.origin, stop)
      if (home) drafts.push(home)
    }
  }
  return finish(drafts, plan?.day ?? day)
}

/** The parts' play times one after the other */
function finish(drafts: Draft[], day: string): Timeline {
  let ms = 0
  const parts: Part[] = drafts.map(({ ms: length, ...d }) => {
    const p = { ...d, playFrom: ms, playTo: ms + Math.max(1, Math.round(length)) }
    ms = p.playTo
    return p
  })
  const hikeM = parts.filter((p) => p.kind === 'hike').reduce((sum, p) => sum + (p.hikeM![p.hikeM!.length - 1] - p.hikeM![0]), 0)
  return { day, parts, start: parts[0].from, end: parts[parts.length - 1].to, duration: ms, hikeM }
}

/** Where the day is at a play time (clamped to the timeline) */
export function momentAt(tl: Timeline, playMs: number): Moment {
  const t = Math.min(tl.duration, Math.max(0, playMs))
  let lo = 0
  let hi = tl.parts.length - 1
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (tl.parts[mid].playTo <= t) lo = mid + 1
    else hi = mid
  }
  const part = tl.parts[lo]
  const f = part.playTo > part.playFrom ? (t - part.playFrom) / (part.playTo - part.playFrom) : 0
  return momentIn(tl, part, part.from + (part.to - part.from) * f)
}

/** The play time the hike starts at, where Preview opens: the ride there and the walk to the start are before it */
export function hikeStartAt(tl: Timeline): number {
  return tl.parts.find((p) => p.kind === 'hike')?.playFrom ?? 0
}

/** The play time that shows a minute of the day (the first, where a minute is shown twice) */
export function playAt(tl: Timeline, minute: number): number {
  if (minute <= tl.start) return 0
  const part = tl.parts.find((p) => minute <= p.to) ?? tl.parts[tl.parts.length - 1]
  const f = part.to > part.from ? Math.min(1, Math.max(0, (minute - part.from) / (part.to - part.from))) : 0
  return part.playFrom + (part.playTo - part.playFrom) * f
}

function momentIn(tl: Timeline, part: Part, minute: number): Moment {
  const { times, coords } = part
  let i = times.findIndex((t) => t > minute)
  if (i === -1) i = times.length - 1
  if (i === 0) i = 1
  const span = times[i] - times[i - 1]
  const f = span > 0 ? Math.min(1, Math.max(0, (minute - times[i - 1]) / span)) : 1
  const at: LonLat = [coords[i - 1][0] + (coords[i][0] - coords[i - 1][0]) * f, coords[i - 1][1] + (coords[i][1] - coords[i - 1][1]) * f]
  const before = tl.parts.filter((p) => p.kind === 'hike' && p.playTo <= part.playFrom).reduce((s, p) => s + (p.hikeM![p.hikeM!.length - 1] - p.hikeM![0]), 0)
  const here = part.kind === 'hike' && part.hikeM ? part.hikeM[i - 1] + (part.hikeM[i] - part.hikeM[i - 1]) * f - part.hikeM[0] : 0
  return { minute, at, part, mode: part.modes[i - 1] ?? null, hikeDone: before + here }
}
