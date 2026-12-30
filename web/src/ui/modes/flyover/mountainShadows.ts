// The shadows the mountains cast on the Flyover's ground. Worked out here, not by Cesium, whose shadows come only from
// what's in view: here a peak behind the camera casts its own too. A grid of heights around the route is swept once
// away from the sun, each cell handing on how high the shadow stands behind it. Pure, but for loadGround.

import type { LonLat } from '../../../data_providers/swisstopo/types'
import { loadTiles, mercator, mercatorHeightsFrom, type Heights, type TileKey } from '../../lookat/terrain'

/** The ground taken in around the route, and its cells: a low sun throws shadows as far as `near` and more; the snow is seen
 *  much further */
export const REACH = { near: { around: 15000, cell: 60 }, far: { around: 55000, cell: 130 } }
/** The same on a phone: fewer and bigger cells */
export const REACH_LITE = { near: { around: 12000, cell: 120 }, far: { around: 40000, cell: 200 } }
const MAX_CELLS = 1100 // a side, for a long route: coarser then
const M_PER_DEG = 111_195

/** Heights row by row from the north-west; the box in degrees */
export type Box = { west: number; south: number; east: number; north: number }
export type Ground = Box & { cols: number; rows: number; dx: number; dy: number; heights: Float32Array }

/** The heights around a line, from the map's 3D terrain tiles; those that can't be had are left at sea level */
export async function loadGround(line: readonly LonLat[], { around, cell: finest }: { around: number; cell: number }, signal: AbortSignal): Promise<Ground> {
  const lons = line.map((p) => p[0])
  const lats = line.map((p) => p[1])
  const perLon = M_PER_DEG * Math.cos(((Math.min(...lats) + Math.max(...lats)) / 2) * (Math.PI / 180))
  const [west, east] = [Math.min(...lons) - around / perLon, Math.max(...lons) + around / perLon]
  const [south, north] = [Math.min(...lats) - around / M_PER_DEG, Math.max(...lats) + around / M_PER_DEG]
  const [width, height] = [(east - west) * perLon, (north - south) * M_PER_DEG]
  const cell = Math.max(finest, width / MAX_CELLS, height / MAX_CELLS)
  const [cols, rows] = [Math.ceil(width / cell), Math.ceil(height / cell)]
  const z = cell > 90 ? 10 : 11
  const [x0, y0] = mercator(west, north).map((v) => Math.floor(v * 2 ** z))
  const [x1, y1] = mercator(east, south).map((v) => Math.floor(v * 2 ** z))
  const keys: TileKey[] = []
  for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) keys.push(`${z}/${x}/${y}`)
  const tiles = new Map<TileKey, Heights>()
  await loadTiles(keys, tiles, signal)
  const at = mercatorHeightsFrom(tiles)
  const heights = new Float32Array(cols * rows)
  for (let r = 0; r < rows; r++) {
    const my = mercator(west, north - ((r + 0.5) / rows) * (north - south))[1]
    for (let c = 0; c < cols; c++) heights[r * cols + c] = at((west + ((c + 0.5) / cols) * (east - west) + 180) / 360, my, z) ?? 0
  }
  return { cols, rows, dx: width / cols, dy: height / rows, heights, west, south, east, north }
}

/** How far each cell stands above the shadow over it, in metres from −128 (deep in it) to 127 (well clear), + 128:
 *  between two suns the shadow's edge moves evenly with these */
export function castShadows({ cols, rows, dx, dy, heights }: Ground, azimuth: number, altitude: number): Uint8ClampedArray {
  const a = (azimuth * Math.PI) / 180
  const [e, s] = [Math.sin(a) / dx, -Math.cos(a) / dy] // towards the sun, in cells: east, south
  const across = Math.abs(e) >= Math.abs(s) // swept column by column, or row by row
  const [main, side] = across ? [cols, rows] : [rows, cols]
  const [major, minor] = across ? [e, s] : [s, e]
  const lean = minor / Math.abs(major) // cells sideways for one towards the sun
  const drop = Math.tan((Math.max(0.5, altitude) * Math.PI) / 180) / Math.abs(major)
  const [mainStep, sideStep] = across ? [1, cols] : [cols, 1]
  const back = major > 0 ? 1 : -1
  const out = new Uint8ClampedArray(cols * rows)
  let before = new Float32Array(side).fill(-1e4) // the top of the shadow, or the ground, on the line nearer the sun
  let here = new Float32Array(side)
  for (let k = 0; k < main; k++) {
    const m = back > 0 ? main - 1 - k : k
    for (let j = 0; j < side; j++) {
      const from = Math.min(side - 1, Math.max(0, j + lean))
      const j0 = Math.min(side - 2, Math.floor(from))
      const shadow = before[j0] + (before[j0 + 1] - before[j0]) * (from - j0) - drop
      const i = m * mainStep + j * sideStep
      const h = heights[i]
      out[i] = Math.round(h - shadow) + 128
      here[j] = Math.max(h, shadow)
    }
    ;[before, here] = [here, before]
  }
  return out
}
