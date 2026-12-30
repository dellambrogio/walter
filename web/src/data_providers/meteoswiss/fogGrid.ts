// What the sea of fog's grid (fog.ts) has at a point. On its own, with nothing of the page's, as the fog tiles' worker
// uses it too (layers/fog.worker.ts).

import type { FogAt, FogGrid, FogGridBox } from './types'

/** The PNG value for overcast */
export const FOG_OVERCAST = 255
const EDGE_CELLS = 8 // the fog fades out over this many cells at the grid's edges

/** How far in from the grid's edge a point is, in cells (0 at the edge, negative outside) */
export function edgeCells(box: FogGridBox, lon: number, lat: number): number {
  const x = ((lon - box.west) / (box.east - box.west)) * box.width
  const y = ((box.north - lat) / (box.north - box.south)) * box.height
  return Math.min(x, y, box.width - x, box.height - y)
}

/** fogAt's fade at the grid's edges, 0-1: what its fog and overcast shares are scaled by */
export const gridEdge = (box: FogGridBox, lon: number, lat: number) => Math.min(1, Math.max(0, edgeCells(box, lon, lat) / EDGE_CELLS))

/**
 * What a point has, blended between the four nearest cell centres: `fog` and `overcast` the share (0-1) of
 * those cells with fog or overcast, `top_m` the fog top of the foggy ones (0 if none), so the fog's edges and its
 * top change smoothly rather than in 1 km steps.
 */
export function fogAt(grid: FogGrid, lon: number, lat: number): FogAt {
  const { box, values, step_m } = grid
  const x = ((lon - box.west) / (box.east - box.west)) * box.width - 0.5
  const y = ((box.north - lat) / (box.north - box.south)) * box.height - 0.5
  const x0 = Math.floor(x), y0 = Math.floor(y)
  const fx = x - x0, fy = y - y0
  let fog = 0, overcast = 0, top = 0
  for (const [dx, dy, w] of [[0, 0, (1 - fx) * (1 - fy)], [1, 0, fx * (1 - fy)], [0, 1, (1 - fx) * fy], [1, 1, fx * fy]]) {
    const cx = x0 + dx, cy = y0 + dy
    if (w === 0 || cx < 0 || cy < 0 || cx >= box.width || cy >= box.height) continue
    const v = values[cy * box.width + cx]
    if (v === FOG_OVERCAST) overcast += w
    else if (v > 0) {
      fog += w
      top += w * v * step_m
    }
  }
  // Faded out over the grid's outer cells, rather than cut off at its edge
  const edge = gridEdge(box, lon, lat)
  return { fog: fog * edge, overcast: overcast * edge, top_m: fog > 1e-6 ? top / fog : 0 }
}

/** How far the fog reaches past the forecast's foggy cells, in cells (~1 km), and how it thins out on the way */
const REACH = 3
const REACH_SIGMA = 1.2
const REACH_GAIN = 3.5 // a straight edge of the forecast is still full fog, a cell past it about half
const kernel = Array.from({ length: 2 * REACH + 1 }, (_, i) => Math.exp(-((i - REACH) ** 2) / (2 * REACH_SIGMA ** 2)))
const kernelSum = kernel.reduce((a, b) => a + b, 0)

/** Per cell: the share of fog around it, that fog's top (m) and the share of overcast, all weighted by nearness */
type Reach = { share: Float32Array; top: Float32Array; grey: Float32Array }
const reaches = new WeakMap<FogGrid, Reach>()

function reachOf(grid: FogGrid): Reach {
  const known = reaches.get(grid)
  if (known) return known
  const { box: { width, height }, values, step_m } = grid
  // Along the rows, then down the columns
  const blur = (from: Float32Array, step: number, along: number, position: (k: number) => number) => {
    const to = new Float32Array(from.length)
    for (let k = 0; k < from.length; k++) {
      const p = position(k)
      let sum = 0
      for (let d = Math.max(-REACH, -p); d <= Math.min(REACH, along - 1 - p); d++) sum += from[k + d * step] * kernel[d + REACH]
      to[k] = sum / kernelSum
    }
    return to
  }
  const around = (from: Float32Array) => blur(blur(from, 1, width, (k) => k % width), width, height, (k) => Math.floor(k / width))
  const foggy = (v: number) => v > 0 && v !== FOG_OVERCAST
  const share = around(Float32Array.from(values, (v) => (foggy(v) ? 1 : 0)))
  const top = around(Float32Array.from(values, (v) => (foggy(v) ? v * step_m : 0)))
  for (let k = 0; k < top.length; k++) top[k] = share[k] > 1e-6 ? top[k] / share[k] : 0
  const grey = around(Float32Array.from(values, (v) => (v === FOG_OVERCAST ? 1 : 0)))
  const reach = { share, top, grey }
  reaches.set(grid, reach)
  return reach
}

/**
 * fogAt for drawing against the real ground: the fog reaches a little past the forecast's foggy cells, thinning out,
 * its top going on level. The forecast is yes or no per ~1 km cell, by the model's own coarse ground: a cell beside
 * the fog is often clear only because its mean height is above the top. Cut off there, the fog had straight edges
 * across valleys and foothills; reaching past, it ends where the slope comes out of it. None over overcast cells.
 */
export function fogNear(grid: FogGrid, lon: number, lat: number): FogAt {
  const { box } = grid
  const at = fogAt(grid, lon, lat)
  const edge = gridEdge(box, lon, lat)
  if (edge === 0) return at
  const { share, top, grey } = reachOf(grid)
  const x = ((lon - box.west) / (box.east - box.west)) * box.width - 0.5
  const y = ((box.north - lat) / (box.north - box.south)) * box.height - 0.5
  const x0 = Math.floor(x), y0 = Math.floor(y)
  const fx = x - x0, fy = y - y0
  let fog = 0, metres = 0, clouds = 0
  for (const [cx, cy, w] of [[x0, y0, (1 - fx) * (1 - fy)], [x0 + 1, y0, fx * (1 - fy)], [x0, y0 + 1, (1 - fx) * fy], [x0 + 1, y0 + 1, fx * fy]]) {
    if (cx < 0 || cy < 0 || cx >= box.width || cy >= box.height) continue
    const k = cy * box.width + cx
    fog += w * share[k]
    metres += w * share[k] * top[k]
    clouds += w * grey[k]
  }
  if (fog < 1e-6) return { ...at, fog: 0, top_m: 0 }
  return { fog: Math.min(1, fog * REACH_GAIN) * (edge - at.overcast), overcast: at.overcast, top_m: metres / fog, mix: fog / (fog + clouds) }
}
