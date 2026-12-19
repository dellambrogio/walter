// The terrain's heights for the Panorama's peaks (and the shadows), read from the same Terrarium tiles as the map's 3D (TERRAIN.tiles, so mostly
// from the browser's cache): each tile decoded once into a Float32Array of 256 × 256 heights. Works in the page
// and in a Web Worker (fetch, createImageBitmap, OffscreenCanvas).

import { TERRAIN } from '../../basemap/basemaps'
import type { LngLat } from './geo'

export const TILE_SIZE = 256

/** A tile's address, "z/x/y" */
export type TileKey = string

/** One tile's heights in metres, row by row from the north-west corner */
export type Heights = Float32Array

/** A point in Web Mercator's unit square: x 0–1 from 180° W, y 0–1 from the north edge */
export function mercator(lon: number, lat: number): [x: number, y: number] {
  const φ = (lat * Math.PI) / 180
  return [(lon + 180) / 360, (1 - Math.log(Math.tan(φ) + 1 / Math.cos(φ)) / Math.PI) / 2]
}

/** The point back in degrees */
export function fromMercator(x: number, y: number): LngLat {
  return [x * 360 - 180, (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI]
}

/** Where a point falls in the tiles of zoom z: its tile and its pixel position inside it (0–256) */
export function tilePosition(lon: number, lat: number, z: number): { key: TileKey; px: number; py: number } {
  const [mx, my] = mercator(lon, lat)
  const x = mx * 2 ** z
  const y = my * 2 ** z
  const tx = Math.floor(x)
  const ty = Math.floor(y)
  return { key: `${z}/${tx}/${ty}`, px: (x - tx) * TILE_SIZE, py: (y - ty) * TILE_SIZE }
}

/** A tile's pixel size in metres at latitude lat */
export const pixelSize = (z: number, lat: number): number =>
  (40_075_017 * Math.cos((lat * Math.PI) / 180)) / 2 ** z / TILE_SIZE

/** Terrarium's colours as heights: (R × 256 + G + B / 256) − 32768 metres */
export function decodeTerrarium(rgba: Uint8ClampedArray): Heights {
  const heights = new Float32Array(rgba.length / 4)
  for (let i = 0, j = 0; i < heights.length; i++, j += 4) heights[i] = rgba[j] * 256 + rgba[j + 1] + rgba[j + 2] / 256 - 32768
  return heights
}

/** The height at a pixel position (px, py in 0–256), bilinear between the four nearest pixels' centres */
export function bilinear(heights: Heights, px: number, py: number): number {
  const fx = Math.min(TILE_SIZE - 1, Math.max(0, px - 0.5))
  const fy = Math.min(TILE_SIZE - 1, Math.max(0, py - 0.5))
  const x0 = Math.floor(fx)
  const y0 = Math.floor(fy)
  const x1 = Math.min(TILE_SIZE - 1, x0 + 1)
  const y1 = Math.min(TILE_SIZE - 1, y0 + 1)
  const ax = fx - x0
  const ay = fy - y0
  const top = heights[y0 * TILE_SIZE + x0] * (1 - ax) + heights[y0 * TILE_SIZE + x1] * ax
  const bottom = heights[y1 * TILE_SIZE + x0] * (1 - ax) + heights[y1 * TILE_SIZE + x1] * ax
  return top * (1 - ay) + bottom * ay
}

/** The height at a point from the tiles at hand (keyed "z/x/y"); undefined when its tile isn't there */
export type HeightAt = (lon: number, lat: number, z: number) => number | undefined

/** The same at a point in Mercator's unit square (see mercator), for the line-of-sight's many samples */
export type MercatorHeightAt = (x: number, y: number, z: number) => number | undefined

export function heightsFrom(tiles: Map<TileKey, Heights>): HeightAt {
  const at = mercatorHeightsFrom(tiles)
  return (lon, lat, z) => at(...mercator(lon, lat), z)
}

/** Keeps the last tile at hand: the samples along a line mostly fall in the same one */
export function mercatorHeightsFrom(tiles: Map<TileKey, Heights>): MercatorHeightAt {
  let lastZ = -1
  let lastX = -1
  let lastY = -1
  let last: Heights | undefined
  return (mx, my, z) => {
    const n = 2 ** z
    const x = mx * n
    const y = my * n
    const tx = Math.floor(x)
    const ty = Math.floor(y)
    if (tx !== lastX || ty !== lastY || z !== lastZ) {
      last = tiles.get(`${z}/${tx}/${ty}`)
      lastZ = z
      lastX = tx
      lastY = ty
    }
    return last && bilinear(last, (x - tx) * TILE_SIZE, (y - ty) * TILE_SIZE)
  }
}

const tileUrl = (key: TileKey) => {
  const [z, x, y] = key.split('/')
  return TERRAIN.tiles.replace('{z}', z).replace('{x}', x).replace('{y}', y)
}

/** Fetches and decodes one tile; rejects when it can't be had */
export async function loadTile(key: TileKey, signal?: AbortSignal): Promise<Heights> {
  const response = await fetch(tileUrl(key), { signal, mode: 'cors' })
  if (!response.ok) throw new Error(`Terrain tile ${key}: HTTP ${response.status}`)
  const bitmap = await createImageBitmap(await response.blob())
  const canvas = new OffscreenCanvas(TILE_SIZE, TILE_SIZE)
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('No 2D canvas')
  context.drawImage(bitmap, 0, 0)
  bitmap.close()
  return decodeTerrarium(context.getImageData(0, 0, TILE_SIZE, TILE_SIZE).data)
}

/** Fetches the tiles not yet in `tiles`, a few at a time; a tile that fails is left out (its ground counts as low) */
export async function loadTiles(keys: Iterable<TileKey>, tiles: Map<TileKey, Heights>, signal?: AbortSignal): Promise<void> {
  const queue = [...keys].filter((k) => !tiles.has(k))
  const worker = async () => {
    for (let key = queue.shift(); key; key = queue.shift()) {
      try {
        tiles.set(key, await loadTile(key, signal))
      } catch (e) {
        if (signal?.aborted) throw e
        console.warn(e)
      }
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
}

/** The zoom used for the eye's own ground: ~13 m pixels in Switzerland */
export const EYE_ZOOM = 13

/** The tiles needed to find the highest ground within `radius` metres of a point */
export function tilesNear([lon, lat]: LngLat, radius: number, z = EYE_ZOOM): TileKey[] {
  const dLat = radius / 110_570
  const dLon = radius / (111_320 * Math.cos((lat * Math.PI) / 180))
  const keys = new Set<TileKey>()
  for (const [x, y] of [[-1, -1], [1, -1], [-1, 1], [1, 1], [0, 0]]) keys.add(tilePosition(lon + x * dLon, lat + y * dLat, z).key)
  return [...keys]
}

/** The highest ground within `radius` metres of a point, sampled on a grid of about the tiles' pixel size */
export function highestNear([lon, lat]: LngLat, radius: number, heightAt: HeightAt, z = EYE_ZOOM): number | undefined {
  const step = Math.max(1, pixelSize(z, lat) / 2)
  const n = Math.ceil(radius / step)
  const mLat = 1 / 110_570
  const mLon = 1 / (111_320 * Math.cos((lat * Math.PI) / 180))
  let best: number | undefined
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      if ((i * i + j * j) * step * step > radius * radius) continue
      const h = heightAt(lon + i * step * mLon, lat + j * step * mLat, z)
      if (h !== undefined && (best === undefined || h > best)) best = h
    }
  return best
}
