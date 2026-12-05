// The sea of fog (MeteoSwiss ICON-CH1, data_providers/meteoswiss/fog.ts), for the day chosen above the map.
// 2D: map tiles made in the browser: each pixel's ground height (the 3D terrain's tiles) against the fog top
// there; pale blue-grey under the fog, a darker grey wash where it's overcast. 3D: the overcast wash only, draped; the fog
// itself is a surface at its top (fogSea.ts).

import maplibregl from 'maplibre-gl'
import { fetchFogGrid, fogAt, type FogAt, type FogGrid, type FogHour, type FogIndex } from '../data_providers/meteoswiss/api'
import { SWISS_BOUNDS, TERRAIN } from '../basemap/basemaps'
import type { LayerContext } from './common'
import type { Overlay } from './overlays'
import { addLayer } from '../ui/map/layerOrder'
import { showFogSea } from './fogSea'

export const FOG: Overlay = { id: 'fog', label: 'Fog', minzoom: 0, opacity: 1, attribution: 'Fog: MeteoSwiss' }

const ID = 'overlay-fog'
const SIZE = 256
const MAXZOOM = 13 // ~13 m a pixel: finer than the terrain (~30 m); MapLibre scales them up past it
const EDGE_M = 50 // the fog fades out over this much height below its top
export const FOG_RGBA = [205, 217, 232, 0.85] as const // a pale blue-grey: white would vanish on the light map
export const OVERCAST_RGBA = [110, 116, 128, 0.42] as const

/** What the tiles draw: everything, or (in 3D, under the sea of fog) only the overcast wash */
export type FogTiles = 'all' | 'overcast'

let index: FogIndex | null = null // the forecast the tiles are made from (set by setFog)

/**
 * One pixel's colour (premultiplied-free RGBA, 0-255) for a ground height and what the place has: fog where the
 * ground is under the top (fading over EDGE_M, and at the fog area's edges), else overcast.
 */
export function fogPixel(height: number, at: FogAt, tiles: FogTiles): [number, number, number, number] {
  const under = Math.min(1, Math.max(0, (at.top_m - height) / EDGE_M))
  const fog = tiles === 'all' ? under * Math.min(1, Math.max(0, (at.fog - 0.25) * 2)) : 0
  if (fog > 0.01) return [FOG_RGBA[0], FOG_RGBA[1], FOG_RGBA[2], Math.round(255 * FOG_RGBA[3] * fog)]
  const grey = Math.min(1, Math.max(0, (at.overcast - 0.25) * 2))
  return grey > 0.01 ? [OVERCAST_RGBA[0], OVERCAST_RGBA[1], OVERCAST_RGBA[2], Math.round(255 * OVERCAST_RGBA[3] * grey)] : [0, 0, 0, 0]
}

/** A tile's pixels from its ground heights (row by row, SIZE × SIZE) and the fog grid */
export function fogTile(heights: Float32Array, z: number, x: number, y: number, grid: FogGrid, tiles: FogTiles): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(SIZE * SIZE * 4)
  const n = 2 ** z
  const lons = Array.from({ length: SIZE }, (_, c) => ((x + (c + 0.5) / SIZE) / n) * 360 - 180)
  for (let r = 0; r < SIZE; r++) {
    const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + (r + 0.5) / SIZE)) / n))) * 180) / Math.PI
    for (let c = 0; c < SIZE; c++) {
      const i = r * SIZE + c
      out.set(fogPixel(heights[i], fogAt(grid, lons[c], lat), tiles), i * 4)
    }
  }
  return out
}

/** Terrarium-encoded heights (the AWS terrain tiles), metres */
export function terrarium(rgba: Uint8ClampedArray): Float32Array {
  const out = new Float32Array(rgba.length / 4)
  for (let i = 0; i < out.length; i++) out[i] = rgba[i * 4] * 256 + rgba[i * 4 + 1] + rgba[i * 4 + 2] / 256 - 32768
  return out
}

async function pixels(url: string, signal: AbortSignal): Promise<Uint8ClampedArray> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`${url}: ${response.status}`)
  const bitmap = await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  const canvas = new OffscreenCanvas(SIZE, SIZE)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(bitmap, 0, 0, SIZE, SIZE)
  return ctx.getImageData(0, 0, SIZE, SIZE).data
}

// fog://<hour's file>/<all|overcast>/{z}/{x}/{y}: a tile made here
maplibregl.addProtocol('fog', async (params, abort) => {
  const [file, tiles, z, x, y] = params.url.slice('fog://'.length).split('/')
  const hour = index?.hours.find((h) => h.file === file)
  if (!index || !hour) return { data: await empty() } // the source before an hour is chosen
  const [grid, ground] = await Promise.all([
    fetchFogGrid(index, hour),
    pixels(TERRAIN.tiles.replace('{z}', z).replace('{x}', x).replace('{y}', y), abort.signal),
  ])
  const canvas = new OffscreenCanvas(SIZE, SIZE)
  canvas.getContext('2d')!.putImageData(new ImageData(fogTile(terrarium(ground), +z, +x, +y, grid, tiles as FogTiles), SIZE), 0, 0)
  return { data: await (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer() }
})

let blank: Promise<ArrayBuffer> | null = null
const empty = () => {
  if (!blank) {
    const canvas = new OffscreenCanvas(1, 1)
    canvas.getContext('2d') // a canvas without a context can't be encoded
    blank = canvas.convertToBlob({ type: 'image/png' }).then((b) => b.arrayBuffer())
  }
  return blank
}

export function addFog({ map }: LayerContext) {
  map.addSource(ID, { type: 'raster', tiles: ['fog://none/all/{z}/{x}/{y}'], tileSize: SIZE, maxzoom: MAXZOOM, bounds: SWISS_BOUNDS, attribution: 'Fog: MeteoSwiss' })
  addLayer(map, { id: ID, type: 'raster', source: ID, layout: { visibility: 'none' }, paint: { 'raster-opacity': 1, 'raster-fade-duration': 0 } })
}

/** Shows the fog of an hour (none: hidden); in 3D the overcast wash and the sea of fog. Returns the undo. */
export function setFog(map: maplibregl.Map, forecast: FogIndex | null, hour: FogHour | null, terrain: boolean): (() => void) | undefined {
  if (forecast && hour) {
    index = forecast
    const url = `fog://${hour.file}/${terrain ? 'overcast' : 'all'}/{z}/{x}/{y}`
    const source = map.getSource<maplibregl.RasterTileSource>(ID)
    if (source && source.tiles?.[0] !== url) source.setTiles([url])
  }
  map.setLayoutProperty(ID, 'visibility', forecast && hour ? 'visible' : 'none')
  if (!forecast || !hour || !terrain) return
  let undo: (() => void) | null = null
  let gone = false
  fetchFogGrid(forecast, hour)
    .then((grid) => {
      if (!gone) undo = showFogSea(map, grid, TERRAIN.exaggeration)
    })
    .catch(() => {}) // no sea of fog: the map stays as it is
  return () => {
    gone = true
    undo?.()
  }
}
