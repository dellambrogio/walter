// The flyover's path, worked out before it starts: where the camera is and what it looks at, every STEP_M along the
// route, in LV95 metres. Pure. The camera follows a smoothed line, so a zigzag path doesn't swing it, and is raised
// wherever a slope would hide the walker or be flown into.

import type { XY } from '../../../data_providers/swisstopo/types'

export const STEP_M = 50
const BACK_M = 900 // behind the walker
const UP_M = 280 // above them
const CLEAR_M = 120 // the least above the ground under the camera
const SIGHT_M = 25 // the least above the ground between the camera and the walker
const SIGHT_AT = [0.25, 0.5, 0.75] // where that's checked, from the walker (0) to the camera (1)
const OPEN_M = 1200 // the opening and the end: from further away, over this much of the route
const OPEN_BY = 1.6 // how much further

export type Ground = { walker: XY[]; camera: XY[]; between: XY[][] }
export type XYZ = [east: number, north: number, up: number]
export type Flight = { length: number; walker: XYZ[]; camera: XYZ[] }

/** The line's points every STEP_M or so (evenly: the last is its end), and its length */
export function resample(line: XY[], step = STEP_M): { points: XY[]; length: number } {
  const at = [0]
  for (let i = 1; i < line.length; i++) at.push(at[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]))
  const length = at[at.length - 1] ?? 0
  const n = Math.max(1, Math.round(length / step))
  const points: XY[] = []
  for (let k = 0, i = 1; k <= n; k++) {
    const d = (length * k) / n
    while (i < line.length - 1 && at[i] < d) i++
    const f = at[i] > at[i - 1] ? (d - at[i - 1]) / (at[i] - at[i - 1]) : 0
    points.push([line[i - 1][0] + (line[i][0] - line[i - 1][0]) * f, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * f])
  }
  return { points, length }
}

/** A Gaussian mean along the values, `sigma` in steps; the ends hold their value */
export function smooth(values: number[], sigma: number): number[] {
  const reach = Math.ceil(sigma * 3)
  const weights = Array.from({ length: 2 * reach + 1 }, (_, i) => Math.exp(-((i - reach) ** 2) / (2 * sigma * sigma)))
  const total = weights.reduce((a, b) => a + b, 0)
  return values.map((_, i) => weights.reduce((sum, w, k) => sum + w * values[Math.min(values.length - 1, Math.max(0, i + k - reach))], 0) / total)
}

/** Each value the highest within `reach` steps */
const highest = (values: number[], reach: number) => values.map((_, i) => Math.max(...values.slice(Math.max(0, i - reach), i + reach + 1)))

const smoothLine = (line: XY[], sigma: number): XY[] => {
  const x = smooth(line.map((p) => p[0]), sigma)
  const y = smooth(line.map((p) => p[1]), sigma)
  return x.map((v, i) => [v, y[i]])
}

/** How much further away the camera is at step i: OPEN_BY more at both ends, eased to none over OPEN_M */
function further(i: number, n: number): number {
  const t = Math.min(1, (Math.min(i, n - i) * STEP_M) / Math.min(OPEN_M, (n * STEP_M) / 2 || 1))
  return 1 + OPEN_BY * (1 - t * t * (3 - 2 * t))
}

/** Where the ground's height is needed, before the camera's own height can be worked out */
export function plan(line: XY[]): Ground {
  const walker = resample(line).points
  const centre = smoothLine(walker, 4)
  const last = centre.length - 1
  // The way the route goes, turned without a jump at north, then smoothed
  const turns: number[] = []
  centre.forEach((_, i) => {
    const a = centre[Math.max(0, i - 4)]
    const b = centre[Math.min(last, i + 10)]
    const raw = Math.atan2(b[1] - a[1], b[0] - a[0])
    const before = turns[i - 1] ?? raw
    turns.push(before + Math.atan2(Math.sin(raw - before), Math.cos(raw - before)))
  })
  const camera = smooth(turns, 10).map((turn, i): XY => {
    const back = BACK_M * further(i, last)
    return [centre[i][0] - Math.cos(turn) * back, centre[i][1] - Math.sin(turn) * back]
  })
  const between = walker.map(([x, y], i) => SIGHT_AT.map((f): XY => [x + (camera[i][0] - x) * f, y + (camera[i][1] - y) * f]))
  return { walker, camera, between }
}

/** The flight, with the ground's heights at plan()'s points */
export function fly(ground: Ground, heights: { walker: number[]; camera: number[]; between: number[][] }): Flight {
  const last = ground.walker.length - 1
  const needed = heights.walker.map((z, i) =>
    Math.max(
      z + UP_M * further(i, last),
      heights.camera[i] + CLEAR_M,
      // The straight line from the walker up to the camera passes SIGHT_M over the ground
      ...SIGHT_AT.map((f, k) => z + (heights.between[i][k] + SIGHT_M - z) / f),
    ),
  )
  // The highest needed nearby, then smoothed over less than that: never far under what's needed, and no jolts
  const up = smooth(highest(needed, 8), 4)
  return {
    length: resample(ground.walker).length,
    walker: ground.walker.map(([x, y], i) => [x, y, heights.walker[i]]),
    camera: ground.camera.map(([x, y], i) => [x, y, up[i]]),
  }
}

/** The point a share (0–1) of the way along evenly spaced points */
export function along(points: XYZ[], share: number): XYZ {
  const at = Math.min(1, Math.max(0, share)) * (points.length - 1)
  const i = Math.min(points.length - 2, Math.floor(at))
  const [a, b] = [points[i], points[i + 1]]
  return [0, 1, 2].map((k) => a[k] + (b[k] - a[k]) * (at - i)) as XYZ
}

/** How long the flight takes at 1×, in ms: 5 s a kilometre, from 40 s to 2 min */
export const flightMs = (length: number) => Math.min(120, Math.max(40, (length / 1000) * 5)) * 1000
