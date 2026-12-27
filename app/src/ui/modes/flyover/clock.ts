// The Flyover's clock: where the walker is and what time it is at each moment of the flight. The flight's pace over
// the ground is even, so the camera glides; the clock runs by the hike's own times (slower uphill), from Preview's
// timeline: the planned start, or 09:00, and the lunch, where the flight rests a moment. Pure.

import { sunPosition } from '../../shared/sun'
import type { Timeline } from '../preview/timeline'

const LUNCH_MS = 3000

export type Clock = {
  duration: number // ms, at 1×
  /** The lunch's minutes of the day; null without one */
  lunch: { from: number; to: number } | null
  /** The share (0–1) of the way, the minute of the day and whether it's lunch, at a play time */
  at: (ms: number) => { share: number; minute: number; lunch: boolean }
}

export function clockOf(tl: Timeline, flightMs: number): Clock {
  const total = tl.hikeM || 1
  // The hike's points: the share of the way and the minute there; the lunch is two at the same place
  const shares: number[] = []
  const minutes: number[] = []
  for (const p of tl.parts) {
    if (!p.hikeM || p.kind !== 'hike') continue
    p.hikeM.forEach((m, i) => {
      shares.push(m / total)
      minutes.push(p.times[i])
    })
  }
  const minuteAt = (share: number) => {
    let lo = 1
    let hi = shares.length - 1
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (shares[mid] < share) lo = mid + 1
      else hi = mid
    }
    const span = shares[lo] - shares[lo - 1]
    const f = span > 0 ? Math.min(1, Math.max(0, (share - shares[lo - 1]) / span)) : 1
    return minutes[lo - 1] + (minutes[lo] - minutes[lo - 1]) * f
  }
  const lunch = tl.parts.find((p) => p.kind === 'lunch')
  const lunchAt = lunch ? lunch.hikeM![0] / total : 1
  const rest = lunch ? LUNCH_MS : 0
  return {
    duration: flightMs + rest,
    lunch: lunch ? { from: lunch.from, to: lunch.to } : null,
    at: (ms) => {
      const before = lunchAt * flightMs
      if (lunch && ms > before && ms < before + rest) return { share: lunchAt, minute: lunch.from + ((lunch.to - lunch.from) * (ms - before)) / rest, lunch: true }
      const share = Math.min(1, Math.max(0, (ms > before ? ms - rest : ms) / flightMs))
      if (lunch && share === lunchAt) return { share, minute: ms > before ? lunch.to : lunch.from, lunch: false }
      return { share, minute: minuteAt(share), lunch: false }
    },
  }
}

const EVERY = 10 // minutes: between them the sun moves evenly enough

/** The sun through the timeline's day at a place, worked out once: read at each frame */
export function sunThrough(tl: Timeline, [lon, lat]: [number, number]): (minute: number) => { azimuth: number; altitude: number } {
  const n = Math.max(1, Math.ceil((tl.end - tl.start) / EVERY))
  const table = Array.from({ length: n + 1 }, (_, i) => sunPosition(tl.day, tl.start + i * EVERY, lat, lon))
  return (minute) => {
    const at = Math.min(n, Math.max(0, (minute - tl.start) / EVERY))
    const i = Math.min(n - 1, Math.floor(at))
    const [a, b] = [table[i], table[i + 1]]
    const turn = ((b.azimuth - a.azimuth + 540) % 360) - 180
    return { azimuth: (a.azimuth + turn * (at - i) + 360) % 360, altitude: a.altitude + (b.altitude - a.altitude) * (at - i) }
  }
}
