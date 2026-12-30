// The closures and detours the cantons report on a hike's way, for the warning at the top of its panel (dayCheck.ts), and
// on a cycling, mountain bike or skating route's (rides/RideClosures.tsx).
// Closures lie on the hiking trails' own lines, so one on the way runs along the hike's; one that only crosses it, or
// a path that starts there, doesn't count.

import { useEffect, useMemo, useState } from 'react'
import { fetchClosuresIn, type Closure, type ClosureLine } from '../../data_providers/geoadmin/api'

type Point = [number, number]
type Line = Point[] // lon, lat

const NEAR_M = 20 // from the hike's line: the same path
const ALONG_M = 100 // closed for this long on the way…
const MOST = 0.8 // …or most of a shorter one: a bridge
const STEP_M = 10
const M_PER_DEG = 111_320

/** How much of a closure's line runs along the hike's, in metres, and how long it is */
export function along(closed: Line, hike: Line): { on: number; length: number } {
  const lonM = M_PER_DEG * Math.cos(((closed[0]?.[1] ?? 0) * Math.PI) / 180)
  const flat = (line: Line) => line.map(([lon, lat]): Point => [lon * lonM, lat * M_PER_DEG])
  const c = flat(closed)
  const xs = c.map((p) => p[0])
  const ys = c.map((p) => p[1])
  const [west, east, south, north] = [Math.min(...xs) - NEAR_M, Math.max(...xs) + NEAR_M, Math.min(...ys) - NEAR_M, Math.max(...ys) + NEAR_M]
  const h = flat(hike)
  const parts: [Point, Point][] = [] // the hike's segments around the closure
  for (let i = 1; i < h.length; i++) {
    const [a, b] = [h[i - 1], h[i]]
    if (Math.max(a[0], b[0]) >= west && Math.min(a[0], b[0]) <= east && Math.max(a[1], b[1]) >= south && Math.min(a[1], b[1]) <= north) parts.push([a, b])
  }
  let on = 0
  let length = 0
  for (let i = 1; i < c.length; i++) {
    const [a, b] = [c[i - 1], c[i]]
    const m = Math.hypot(b[0] - a[0], b[1] - a[1])
    length += m
    const n = Math.max(1, Math.ceil(m / STEP_M))
    for (let k = 0; k < n; k++) {
      const t = (k + 0.5) / n
      const p: Point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      if (parts.some(([s, e]) => distance(p, s, e) <= NEAR_M)) on += m / n
    }
  }
  return { on, length }
}

function distance(p: Point, a: Point, b: Point): number {
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
  const len = dx * dx + dy * dy
  const t = len ? Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len)) : 0
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy)
}

const DATES = /^(\d\d)\.(\d\d)\.(\d{4})\s*[–-]\s*(\d\d)\.(\d\d)\.(\d{4})$/

/** The first and last day of "18.08.2026 – 31.03.2027"; null for one in words ("until further notice") */
function dates(duration: string | null): [string, string] | null {
  const m = duration?.match(DATES)
  return m ? [`${m[3]}-${m[2]}-${m[1]}`, `${m[6]}-${m[5]}-${m[4]}`] : null
}

/** In force on the day; one whose dates are in words counts as in force */
export function inForce(c: Pick<Closure, 'duration'>, day: string): boolean {
  const span = dates(c.duration)
  return !span || (span[0] <= day && day <= span[1])
}

/** "until 31 March 2027", or what the canton wrote */
export function lasting(c: Closure): string | null {
  const span = dates(c.duration)
  if (!span) return c.duration && c.duration[0].toLowerCase() + c.duration.slice(1)
  return `until ${new Date(`${span[1]}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' })}`
}

/** "Beatenberg: Bireflue II" is a part of the closure at "Beatenberg: Bireflue" */
const place = (c: Closure) => c.title.replace(/\s+[IVX]+$/, '')

/** detour: a closed way has an official way around it */
export type OnWay = { closure: Closure; detour: boolean }

/** The closures on a hike's way on a day, one per place; and the detours it runs along where nothing is closed on it */
export function closuresOnWay(closures: ClosureLine[], hike: Line, day: string): OnWay[] {
  const now = closures.filter((c) => inForce(c, day))
  const detours = new Set(now.filter((c) => c.kind === 'detour').map(place))
  const found = new Map<string, OnWay>()
  for (const c of [...now].sort((a, b) => Number(a.kind === 'detour') - Number(b.kind === 'detour'))) {
    if (found.has(place(c))) continue
    const { on, length } = along(c.line, hike)
    if (on >= ALONG_M || (length > 0 && on >= MOST * length)) found.set(place(c), { closure: c, detour: c.kind === 'closure' && detours.has(place(c)) })
  }
  return [...found.values()]
}

/** The closures on the way; null while they're asked; 'failed': the service can't be reached */
export function useClosuresOnWay(line: Line | null, day: string, layer?: string): OnWay[] | null | 'failed' {
  const [answer, setAnswer] = useState<{ line: Line; closures: ClosureLine[] | null } | null>(null)
  useEffect(() => {
    if (!line || line.length < 2) return
    let gone = false
    const set = (closures: ClosureLine[] | null) => !gone && setAnswer({ line, closures })
    fetchClosuresIn(line, layer).then(set, () => set(null))
    return () => {
      gone = true
    }
  }, [line, layer])
  return useMemo(() => {
    if (!line || answer?.line !== line) return null
    return answer.closures ? closuresOnWay(answer.closures, line, day) : 'failed'
  }, [answer, line, day])
}
