// The hike's timeline (spec R9, R14), for the phone's Preview and the Flyover's clock: the hike with its lunch at the
// halfway time, on one clock (minutes since midnight of the day) and one play time (ms), at the plan's times; without
// a plan, from 09:00.
//
// Every part has its line and a time at each point, so where you are at a minute is an interpolation; the play
// time runs linearly through each part's minutes: 60–90 s for the hike, 2 s for lunch.

import type { LonLat } from '../../../data_providers/swisstopo/types'
import type { DayPlan } from '../../trip/calendar'

export type PartKind = 'hike' | 'lunch'

export type Part = {
  kind: PartKind
  label: string // what's happening: "Hike", "Lunch"
  coords: LonLat[]
  times: number[] // the minute at each point, never decreasing
  hikeM: number[] // the metres of the hike done at each point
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
  hikeDone: number // metres of the hike done
}

/** The hike's line, from its start to its end; heights (metres) when known */
export type HikeLine = ([number, number] | [number, number, number])[]

export const HIKE_ONLY_START = 9 * 60
const LUNCH_MS = 2000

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

type Draft = Omit<Part, 'playFrom' | 'playTo'> & { ms: number }

/** The hike, split at its halfway time for lunch when there is one */
function hike(line: HikeLine, from: number, moving: number, lunch: number, msPerMinute: number): Draft[] {
  const { times, cum } = hikeTimes(line, from, moving)
  const coords = line.map(lonLat)
  const part = (c: LonLat[], t: number[], m: number[]): Draft => ({
    kind: 'hike', label: 'Hike', coords: c, times: t, hikeM: m, from: t[0], to: t[t.length - 1], ms: (t[t.length - 1] - t[0]) * msPerMinute,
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
  const pause: Draft = { kind: 'lunch', label: 'Lunch', coords: [mid, mid], times: [half, half + lunch], hikeM: [midM, midM], from: half, to: half + lunch, ms: LUNCH_MS }
  return [a, pause, b]
}

export type TimelineInput = {
  line: HikeLine
  hikeHours: number // the hike's moving time without a plan (the panel's)
  plan: Pick<DayPlan, 'day' | 'hike'> | null
  day: string // without a plan
}

/** The hike as a timeline; null for a line of fewer than two points */
export function buildTimeline({ line, hikeHours, plan, day }: TimelineInput): Timeline | null {
  if (line.length < 2) return null
  const moving = Math.max(1, plan ? plan.hike.end - plan.hike.start - plan.hike.lunch : Math.round(hikeHours * 60))
  const parts = hike(line, plan?.hike.start ?? HIKE_ONLY_START, moving, plan?.hike.lunch ?? 0, hikePlayMs(moving) / moving)
  return finish(parts, plan?.day ?? day)
}

/** The parts' play times one after the other */
function finish(drafts: Draft[], day: string): Timeline {
  let ms = 0
  const parts: Part[] = drafts.map(({ ms: length, ...d }) => {
    const p = { ...d, playFrom: ms, playTo: ms + Math.max(1, Math.round(length)) }
    ms = p.playTo
    return p
  })
  const hikeM = parts.filter((p) => p.kind === 'hike').reduce((sum, p) => sum + (p.hikeM[p.hikeM.length - 1] - p.hikeM[0]), 0)
  return { day, parts, start: parts[0].from, end: parts[parts.length - 1].to, duration: ms, hikeM }
}

/** Where the hiker is at a play time (clamped to the timeline) */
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
  const before = tl.parts.filter((p) => p.kind === 'hike' && p.playTo <= part.playFrom).reduce((s, p) => s + (p.hikeM[p.hikeM.length - 1] - p.hikeM[0]), 0)
  const here = part.kind === 'hike' ? part.hikeM[i - 1] + (part.hikeM[i] - part.hikeM[i - 1]) * f - part.hikeM[0] : 0
  return { minute, at, part, hikeDone: before + here }
}
