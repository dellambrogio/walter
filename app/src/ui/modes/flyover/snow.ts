// The snow lying on the Flyover's ground: MeteoSwiss's depth for the hiking day, on its ~1 km grid, brought to the real
// ground: more above a cell's own mean height, less below it and on cliffs, so the snow line follows the slopes. Pure.

import { snowAt } from '../../../data_providers/meteoswiss/api'
import type { SnowGrid } from '../../../data_providers/meteoswiss/types'
import type { Ground } from './mountainShadows'

const PER_M = 1 / 350 // of the cell's depth, gained for each metre above its mean height
const FULL_CM = 25 // covers all; under it, thinner

/** How much snow covers each of the ground's cells, 0–255 */
export function snowCover(ground: Ground, snow: SnowGrid): Uint8ClampedArray {
  const { cols, rows, dx, dy, heights, west, south, east, north } = ground
  // The model's cells as blocks of ours: their mean height, and the depth at their middle, read between the middles
  const [bw, bh] = [Math.max(1, Math.round(1100 / dx)), Math.max(1, Math.round(1100 / dy))]
  const [bc, br] = [Math.ceil(cols / bw), Math.ceil(rows / bh)]
  const mean = new Float32Array(bc * br)
  const depth = new Float32Array(bc * br)
  for (let r = 0; r < br; r++) {
    for (let c = 0; c < bc; c++) {
      let sum = 0
      let n = 0
      for (let y = r * bh; y < Math.min(rows, (r + 1) * bh); y++) for (let x = c * bw; x < Math.min(cols, (c + 1) * bw); x++) {
        sum += heights[y * cols + x]
        n++
      }
      mean[r * bc + c] = sum / n
      depth[r * bc + c] = snowAt(snow, west + (((c + 0.5) * bw) / cols) * (east - west), north - (((r + 0.5) * bh) / rows) * (north - south)) ?? 0
    }
  }
  const between = (of: Float32Array, x: number, y: number) => {
    const fx = Math.min(bc - 1, Math.max(0, x / bw - 0.5))
    const fy = Math.min(br - 1, Math.max(0, y / bh - 0.5))
    const [x0, y0] = [Math.floor(fx), Math.floor(fy)]
    const [x1, y1] = [Math.min(bc - 1, x0 + 1), Math.min(br - 1, y0 + 1)]
    const [ax, ay] = [fx - x0, fy - y0]
    return (of[y0 * bc + x0] * (1 - ax) + of[y0 * bc + x1] * ax) * (1 - ay) + (of[y1 * bc + x0] * (1 - ax) + of[y1 * bc + x1] * ax) * ay
  }
  const cover = new Uint8ClampedArray(cols * rows)
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cm = between(depth, c + 0.5, r + 0.5)
      if (cm <= 0) continue
      const i = r * cols + c
      const here = cm * Math.min(2, Math.max(0, 1 + (heights[i] - between(mean, c + 0.5, r + 0.5)) * PER_M))
      const slope = Math.hypot(
        (heights[r * cols + Math.min(cols - 1, c + 1)] - heights[r * cols + Math.max(0, c - 1)]) / (2 * dx),
        (heights[Math.min(rows - 1, r + 1) * cols + c] - heights[Math.max(0, r - 1) * cols + c]) / (2 * dy),
      )
      const holds = Math.min(1, Math.max(0.15, 1 - (slope - 0.8) / 0.7)) // from about 40° it slides off
      cover[i] = 255 * Math.min(1, here / FULL_CM) ** 0.7 * holds
    }
  }
  return cover
}
