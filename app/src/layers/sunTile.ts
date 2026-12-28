// The sunlight's tiles, pixel by pixel (sunSpots.ts shows them): pure, so a Web Worker makes them (sun.worker.ts)

import { fogNear } from '../data_providers/meteoswiss/fogGrid'
import type { CloudsGrid, FogAt, FogGrid } from '../data_providers/meteoswiss/types'

export const SUN_TILE_SIZE = 256
/** The light's colour, a warm pale gold, and its strength in full sun with the sun high */
export const SUN_RGB = [255, 206, 92] as const
export const SUN_ALPHA = 0.36
/** The light fades out over this much height below the fog top */
const EDGE_M = 60
/** High clouds (cirrus) let this share of the sun through where they cover the whole sky */
const HIGH_THROUGH = 0.5
/** The light fades out over this many cells at the cloud grid's edges */
const EDGE_CELLS = 4

export const smoothstep = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return x * x * (3 - 2 * x)
}

const mercatorY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))

type Clouds = Pick<CloudsGrid, 'box' | 'low' | 'mid' | 'high'>

/** A latitude's row in the cloud grid (rows even in Mercator y), 0 at its north edge */
function rowAt({ north, south, height }: Clouds['box'], lat: number): number {
  const top = mercatorY(north)
  return ((top - mercatorY(lat)) / (top - mercatorY(south))) * height
}

/** The cloud cover at a point, 0-1 per layer, blended between the four nearest cells;
 *  `edge` fades out at the grid's edges (0 outside). `row`: the latitude's rowAt, when it's known already */
export type CoverAt = { low: number; mid: number; high: number; edge: number }

export function coverAt(grid: Clouds, lon: number, lat: number, row = rowAt(grid.box, lat)): CoverAt {
  const { box } = grid
  const x = ((lon - box.west) / (box.east - box.west)) * box.width - 0.5
  const y = row - 0.5
  const edgeCells = Math.min(x + 0.5, y + 0.5, box.width - 0.5 - x, box.height - 0.5 - y)
  const edge = Math.min(1, Math.max(0, edgeCells / EDGE_CELLS))
  if (edge === 0) return { low: 1, mid: 1, high: 1, edge }
  const cx = (c: number) => Math.min(box.width - 1, Math.max(0, c))
  const cy = (r: number) => Math.min(box.height - 1, Math.max(0, r))
  const x0 = Math.floor(x), y0 = Math.floor(y)
  const fx = x - x0, fy = y - y0
  const at = (values: Uint8Array) => {
    const v = (c: number, r: number) => Math.min(100, values[cy(r) * box.width + cx(c)]) / 100
    return (v(x0, y0) * (1 - fx) + v(x0 + 1, y0) * fx) * (1 - fy) + (v(x0, y0 + 1) * (1 - fx) + v(x0 + 1, y0 + 1) * fx) * fy
  }
  return { low: at(grid.low), mid: at(grid.mid), high: at(grid.high), edge }
}

/**
 * How much sun reaches a point, 0-1, from the cloud cover there and (null: no fog forecast) the fog: none under the
 * fog; above it, the low clouds are the fog's own, so only the mid and high ones shade it. The low and mid clouds
 * shade fully, the high ones (thin) by half. Soft: a sky a third covered still has its sunny spells.
 */
export function sunshine(cover: CoverAt, fog: FogAt | null, height: number): number {
  const clamp = (v: number) => Math.min(1, Math.max(0, v))
  const share = fog ? clamp((fog.fog - 0.25) * 2) : 0 // as the Fog layer draws it (fog.ts)
  const under = share * clamp(((fog?.top_m ?? 0) - height) / EDGE_M)
  const above = share * clamp((height - (fog?.top_m ?? 0)) / EDGE_M)
  const low = cover.low * (1 - above)
  const through = (1 - low) * (1 - cover.mid) * (1 - (1 - HIGH_THROUGH) * cover.high)
  return (1 - under) * smoothstep(0.3, 0.85, through) * cover.edge
}

/** One pixel (RGBA, 0-255) for its sunshine (0-1); the sun's strength is the layer's opacity */
export function sunPixel(sun: number): [number, number, number, number] {
  const a = Math.round(255 * SUN_ALPHA * sun)
  return a < 1 ? [0, 0, 0, 0] : [SUN_RGB[0], SUN_RGB[1], SUN_RGB[2], a]
}

/** A tile's pixels from its ground heights (row by row, SUN_TILE_SIZE × SUN_TILE_SIZE), the cloud grid and the fog grid (null: none) */
export function sunTile(heights: Float32Array, z: number, x: number, y: number, clouds: Clouds, fog: FogGrid | null): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(SUN_TILE_SIZE * SUN_TILE_SIZE * 4)
  const n = 2 ** z
  const lons = Array.from({ length: SUN_TILE_SIZE }, (_, c) => ((x + (c + 0.5) / SUN_TILE_SIZE) / n) * 360 - 180)
  for (let r = 0; r < SUN_TILE_SIZE; r++) {
    const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + (r + 0.5) / SUN_TILE_SIZE)) / n))) * 180) / Math.PI
    const row = rowAt(clouds.box, lat)
    for (let c = 0; c < SUN_TILE_SIZE; c++) {
      const i = r * SUN_TILE_SIZE + c
      const sun = sunshine(coverAt(clouds, lons[c], lat, row), fog && fogNear(fog, lons[c], lat), heights[i])
      out.set(sunPixel(sun), i * 4)
    }
  }
  return out
}
