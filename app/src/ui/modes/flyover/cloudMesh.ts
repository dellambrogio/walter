// The shape of the Flyover's clouds: from an hour of MeteoSwiss's forecast (a ~2 km grid), a sheet's vertices for each layer
// around the route. Pure.

import type { CloudsGrid } from '../../../data_providers/meteoswiss/types'
import { LOW_BASE_M, RAIN_FULL_MM, SNOW_FULL_MM } from '../../../layers/clouds'
import { fromMercator, mercator } from '../../lookat/terrain'
import type { SheetMesh } from './sheet'

const AROUND_DEG = { lon: 0.8, lat: 0.55 }
const LOW_TOP_M = 2000 // the base's limit: a higher one is another layer's
const LEVEL = 3 // cells: the ground under the clouds, evened out over this many each way, as their base is level

/** The grid's first and last cells in a box, and where its rows are (even in Mercator) */
function windowOf({ box }: CloudsGrid, [west, south, east, north]: [number, number, number, number]) {
  const [, top] = mercator(box.west, box.north)
  const [, bottom] = mercator(box.west, box.south)
  const col = (lon: number) => Math.min(box.width - 1, Math.max(0, Math.floor(((lon - box.west) / (box.east - box.west)) * box.width)))
  const row = (lat: number) => Math.min(box.height - 1, Math.max(0, Math.floor(((mercator(0, lat)[1] - top) / (bottom - top)) * box.height)))
  return {
    c0: col(west - AROUND_DEG.lon), c1: col(east + AROUND_DEG.lon), r0: row(north + AROUND_DEG.lat), r1: row(south - AROUND_DEG.lat),
    lonOf: (c: number) => box.west + ((c + 0.5) / box.width) * (box.east - box.west),
    latOf: (r: number) => fromMercator(0, top + ((r + 0.5) / box.height) * (bottom - top))[1],
  }
}

/** Low clouds as three sheets from their base up, the middle and the high ones as one each; from the top down, as they're drawn
 *  mostly from below */
export function cloudMesh(grid: CloudsGrid, bounds: [number, number, number, number]): SheetMesh {
  const percent = (cover: Uint8Array) => (i: number) => Math.min(100, cover[i]) / 100
  return layersMesh(grid, bounds, [
    { cover: percent(grid.high), high: 9000, up: 0, thin: 0.55, billows: 0 },
    { cover: percent(grid.mid), high: 4600, up: 0, thin: 0.9, billows: 1 },
    ...[450, 200, 0].map((up) => ({ cover: percent(grid.low), up, thin: 1, billows: 2, wet: true })),
  ])
}

/** The clouds of the areas where a thunderstorm is likely: from the low clouds' base up high, over the clouds that are there */
export const stormMesh = (grid: CloudsGrid, bounds: [number, number, number, number]): SheetMesh =>
  layersMesh(grid, bounds, [3400, 1900, 800, 60].map((up, k) => ({ cover: (i) => (grid.cloud[i] >= grid.storm ? 1 : 0), up, thin: 1, billows: 3 + k, wet: true })))

type Layer = {
  cover: (cell: number) => number // the share of the sky, 0–1
  up: number // m over the low clouds' base, or over `high`
  high?: number
  thin: number
  billows: number // each layer has some of its own
  wet?: boolean // darker with the rain or the snow falling from it
}

function layersMesh(grid: CloudsGrid, bounds: [number, number, number, number], layers: Layer[]): SheetMesh {
  const { c0, c1, r0, r1, lonOf, latOf } = windowOf(grid, bounds)
  const { width, height } = grid.box
  const [cols, rows] = [c1 - c0 + 1, r1 - r0 + 1]
  const level = (of: (i: number) => number, r: number, c: number) => {
    let sum = 0
    let n = 0
    for (let y = Math.max(0, r - LEVEL); y <= Math.min(height - 1, r + LEVEL); y++) for (let x = Math.max(0, c - LEVEL); x <= Math.min(width - 1, c + LEVEL); x++) {
      sum += of(y * width + x)
      n++
    }
    return sum / n
  }
  const base = (i: number) => grid.ground[i] + (Number.isNaN(grid.base[i]) ? LOW_BASE_M : Math.min(LOW_TOP_M, grid.base[i]))
  const points: number[] = []
  const look: number[] = []
  const indices: number[] = []
  const lon0 = lonOf(c0)
  const lat0 = latOf(r0)
  layers.forEach(({ cover, up, high, thin, billows, wet }) => {
    const first = points.length / 3
    let any = false
    for (let r = r0; r <= r1 && !any; r++) for (let c = c0; c <= c1 && !any; c++) any = cover(r * width + c) > 0
    if (!any) return
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const i = r * width + c
        const [lon, lat] = [lonOf(c), latOf(r)]
        const share = cover(i) * thin
        points.push(lon, lat, (high ?? level(base, r, c)) + up)
        look.push((lon - lon0) * 76 + 300 + 41 * billows, (lat - lat0) * 111 + 300 + 23 * billows, share, wet ? wetness(grid, i) : 0)
      }
    }
    for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) {
      const a = first + r * cols + c
      indices.push(a, a + 1, a + cols, a + 1, a + cols + 1, a + cols)
    }
  })
  return { points: Float64Array.from(points), look: Float32Array.from(look), indices: Uint32Array.from(indices) }
}

const wetness = (grid: CloudsGrid, i: number) => Math.min(1, Math.sqrt((grid.rain[i] * grid.step_mm) / RAIN_FULL_MM) + Math.sqrt((grid.snow[i] * grid.step_mm) / SNOW_FULL_MM))
