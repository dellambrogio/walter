// The hike's timeline (spec R9, R14), for the Flyover's clock: the hike with its lunch at the halfway time, in minutes since
// midnight of the day, at the plan's times; without a plan, from 09:00. Every part has a time at each point of its line.

import type { DayPlan } from '../../trip/calendar'

export type PartKind = 'hike' | 'lunch'

export type Part = {
  kind: PartKind
  times: number[] // the minute at each point, never decreasing
  hikeM: number[] // the metres of the hike done at each point
  from: number // minutes
  to: number
}

export type Timeline = { day: string; parts: Part[]; start: number; end: number; hikeM: number }

/** The hike's line, from its start to its end; heights (metres) when known */
export type HikeLine = ([number, number] | [number, number, number])[]

export const HIKE_ONLY_START = 9 * 60

export function metres([lon1, lat1]: readonly number[], [lon2, lat2]: readonly number[]): number {
  const rad = Math.PI / 180
  const dLat = (lat2 - lat1) * rad
  const dLon = (lon2 - lon1) * rad
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLon / 2) ** 2
  return 6_371_000 * 2 * Math.asin(Math.min(1, Math.sqrt(a)))
}

/** On wheels: km/h on the flat, and the metres up that take an hour more; downhill as on the flat */
export type Pace = { kmh: number; climb: number }

/** On foot, DIN 33466 per segment (4 km/h, 300 m/h up, 500 m/h down, the smaller half), else at `pace`; scaled to `minutes` in all */
function hikeTimes(line: HikeLine, from: number, minutes: number, pace?: Pace): { times: number[]; cum: number[] } {
  const cum = [0]
  const cost = [0]
  for (let i = 1; i < line.length; i++) {
    const d = metres(line[i - 1], line[i])
    const dz = (line[i][2] ?? 0) - (line[i - 1][2] ?? 0)
    const flat = d / 4000
    const climb = dz > 0 ? dz / 300 : -dz / 500
    cum.push(cum[i - 1] + d)
    cost.push(cost[i - 1] + (pace ? d / 1000 / pace.kmh + Math.max(0, dz) / pace.climb : Math.max(flat, climb) + Math.min(flat, climb) / 2))
  }
  const total = cost[cost.length - 1]
  const times = cost.map((c, i) => from + minutes * (total > 0 ? c / total : i / Math.max(1, line.length - 1)))
  return { times, cum }
}

/** The hike, split at its halfway time for lunch when there is one */
function hike(line: HikeLine, from: number, moving: number, lunch: number, pace?: Pace): Part[] {
  const { times, cum } = hikeTimes(line, from, moving, pace)
  const part = (t: number[], m: number[]): Part => ({ kind: 'hike', times: t, hikeM: m, from: t[0], to: t[t.length - 1] })
  if (lunch <= 0) return [part(times, cum)]
  // Split at the halfway minute, the metres there interpolated
  const half = from + moving / 2
  let i = times.findIndex((t) => t >= half)
  if (i <= 0) i = 1
  const f = times[i] > times[i - 1] ? (half - times[i - 1]) / (times[i] - times[i - 1]) : 0
  const midM = cum[i - 1] + (cum[i] - cum[i - 1]) * f
  return [
    part([...times.slice(0, i), half], [...cum.slice(0, i), midM]),
    { kind: 'lunch', times: [half, half + lunch], hikeM: [midM, midM], from: half, to: half + lunch },
    part([half, ...times.slice(i)].map((t) => t + lunch), [midM, ...cum.slice(i)]),
  ]
}

export type TimelineInput = {
  line: HikeLine
  hikeHours: number // the hike's moving time without a plan (the panel's)
  plan: Pick<DayPlan, 'day' | 'hike'> | null
  day: string // without a plan
  pace?: Pace // not on foot
}

/** The hike as a timeline; null for a line of fewer than two points */
export function buildTimeline({ line, hikeHours, plan, day, pace }: TimelineInput): Timeline | null {
  if (line.length < 2) return null
  const moving = Math.max(1, plan ? plan.hike.end - plan.hike.start - plan.hike.lunch : Math.round(hikeHours * 60))
  const parts = hike(line, plan?.hike.start ?? HIKE_ONLY_START, moving, plan?.hike.lunch ?? 0, pace)
  const hikeM = parts.filter((p) => p.kind === 'hike').reduce((sum, p) => sum + (p.hikeM[p.hikeM.length - 1] - p.hikeM[0]), 0)
  return { day: plan?.day ?? day, parts, start: parts[0].from, end: parts[parts.length - 1].to, hikeM }
}
