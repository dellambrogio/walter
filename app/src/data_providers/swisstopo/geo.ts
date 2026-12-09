// Swiss coordinates without a projection library: swisstopo's approximate formulas between WGS84 and
// LV95 (CH1903+), accurate to about 1 m inside Switzerland ("Approximate formulas for the transformation
// between Swiss projection coordinates and WGS84", swisstopo).

import type { LonLat, XY } from './types'

export type { LonLat, XY }

export function toLv95([lon, lat]: LonLat): XY {
  const p = (lat * 3600 - 169028.66) / 10000
  const l = (lon * 3600 - 26782.5) / 10000
  const east = 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l ** 3
  const north = 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p ** 3
  return [east, north]
}

export function toWgs84([east, north]: XY): LonLat {
  const y = (east - 2600000) / 1e6
  const x = (north - 1200000) / 1e6
  const l = 2.6779094 + 4.728982 * y + 0.791484 * y * x + 0.1306 * y * x * x - 0.0436 * y ** 3
  const p = 16.9023892 + 3.238272 * x - 0.270978 * y * y - 0.002528 * x * x - 0.0447 * y * y * x - 0.014 * x ** 3
  return [(l * 100) / 36, (p * 100) / 36]
}

export const round = (v: number, digits: number) => Math.round(v * 10 ** digits) / 10 ** digits

/** The point a given fraction of the way along a line (0 = start, 1 = end), by length. */
export function pointAlong(line: LonLat[], fraction: number): LonLat | null {
  if (line.length === 0) return null
  if (line.length === 1) return line[0]
  // Degrees of longitude shrink with latitude: scale them to be comparable to latitude, enough for a hike
  const k = Math.cos((line[0][1] * Math.PI) / 180)
  const seg = (a: LonLat, b: LonLat) => Math.hypot((b[0] - a[0]) * k, b[1] - a[1])
  let total = 0
  for (let i = 1; i < line.length; i++) total += seg(line[i - 1], line[i])
  let left = Math.max(0, Math.min(1, fraction)) * total
  for (let i = 1; i < line.length; i++) {
    const d = seg(line[i - 1], line[i])
    if (left <= d || i === line.length - 1) {
      const t = d === 0 ? 0 : Math.min(1, left / d)
      const [a, b] = [line[i - 1], line[i]]
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
    }
    left -= d
  }
  return line[line.length - 1]
}

export const distance = ([x1, y1]: XY, [x2, y2]: XY) => Math.hypot(x2 - x1, y2 - y1)

/** Distance from a point to a polyline and where along it the nearest point lies (0 = start, 1 = end). */
export function locate(point: XY, line: XY[]): { distance: number; position: number } {
  let best = Infinity
  let bestAlong = 0
  let total = 0
  const lengths: number[] = []
  for (let i = 1; i < line.length; i++) {
    lengths.push(distance(line[i - 1], line[i]))
  }
  let along = 0
  for (let i = 1; i < line.length; i++) {
    const [ax, ay] = line[i - 1]
    const [bx, by] = line[i]
    const len = lengths[i - 1]
    const t = len ? Math.max(0, Math.min(1, ((point[0] - ax) * (bx - ax) + (point[1] - ay) * (by - ay)) / (len * len))) : 0
    const d = distance(point, [ax + t * (bx - ax), ay + t * (by - ay)])
    if (d < best) {
      best = d
      bestAlong = along + t * len
    }
    along += len
  }
  total = along
  if (line.length === 1) best = distance(point, line[0])
  return { distance: best, position: total ? bestAlong / total : 0 }
}

/** The part of a line (LV95) between two fractions of its length (0-1) */
export function sliceAlong(line: XY[], from: number, to: number): XY[] {
  const cum = [0]
  for (let i = 1; i < line.length; i++) cum.push(cum[i - 1] + distance(line[i - 1], line[i]))
  const total = cum[cum.length - 1]
  const at = (d: number): XY => {
    const i = Math.max(1, cum.findIndex((c) => c >= d))
    const t = cum[i] === cum[i - 1] ? 0 : (d - cum[i - 1]) / (cum[i] - cum[i - 1])
    return [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t]
  }
  const a = Math.max(0, Math.min(1, from)) * total, b = Math.max(0, Math.min(1, to)) * total
  return [at(a), ...line.filter((_, i) => cum[i] > a && cum[i] < b), at(b)]
}
