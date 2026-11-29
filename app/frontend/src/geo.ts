// Swiss coordinates without a projection library: swisstopo's approximate formulas between WGS84 and
// LV95 (CH1903+), accurate to about 1 m inside Switzerland ("Approximate formulas for the transformation
// between Swiss projection coordinates and WGS84", swisstopo).

export type LonLat = [number, number]
export type XY = [number, number] // LV95 east, north in metres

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
