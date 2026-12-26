// The sea of fog (MeteoSwiss ICON-CH1 and ICON-CH2, data_providers/meteoswiss/fog.ts), for the day chosen above the map.
// 2D: map tiles made in the browser: each pixel's ground height (the 3D terrain's tiles) against the fog top
// there; grey or white (fogTones.ts, by base map) under the fog, mottled cloud cover where it's overcast. 3D: the cloud cover only, draped; the fog
// itself is a surface at its top, and the overcast's clouds one at theirs (fogSea.ts).

import * as maplibregl from 'maplibre-gl'
import { edgeCells, fetchDeckGrid, fetchFogGrid, fogNear, gridEdge, type FogAt, type FogGrid, type FogHour, type FogIndex } from '../data_providers/meteoswiss/api'
import { SWISS_BOUNDS, TERRAIN } from '../basemap/basemaps'
import type { LayerContext } from './common'
import type { Overlay } from './overlays'
import { addLayer } from '../ui/map/layerOrder'
import { showFogSea } from './fogSea'
import { toneById, type FogTone } from './fogTones'
import { track } from '../ui/shared/loading'

export const FOG: Overlay = { id: 'fog', label: 'Fog', minzoom: 0, opacity: 1, attribution: 'Fog: MeteoSwiss' }

const ID = 'overlay-fog'
const SIZE = 256
const MAXZOOM = 13 // ~13 m a pixel: finer than the terrain (~30 m); MapLibre scales them up past it
const EDGE_M = 50 // the fog fades out over this much height below its top

/** What the tiles draw: everything, or (in 3D, under the sea of fog) only the overcast cloud cover */
export type FogTiles = 'all' | 'overcast'

let index: FogIndex | null = null // the forecast the tiles are made from (set by setFog)

const smoothstep = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return x * x * (3 - 2 * x)
}

// Value noise on a lattice: a hash of the corner, blended smoothly
const hash = (i: number, j: number) => {
  let h = Math.imul(i, 374761393) + Math.imul(j, 668265263)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295
}
function valueNoise(x: number, y: number): number {
  const i = Math.floor(x), j = Math.floor(y)
  const fx = x - i, fy = y - j
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy)
  const top = hash(i, j) * (1 - u) + hash(i + 1, j) * u
  const bottom = hash(i, j + 1) * (1 - u) + hash(i + 1, j + 1) * u
  return top * (1 - v) + bottom * v
}

/** The clouds' texture at a place, 0-1: patches of ~25, 9 and 3 km, the same in every tile and zoom */
export function cloudNoise(lon: number, lat: number): number {
  const x = lon * 76, y = lat * 111 // ~km in Switzerland
  return 0.55 * valueNoise(x / 25, y / 25) + 0.3 * valueNoise(x / 9 + 17, y / 9 + 5) + 0.15 * valueNoise(x / 3 + 41, y / 3 + 29)
}

/**
 * One pixel's colour (premultiplied-free RGBA, 0-255) for a ground height, what the place has and the clouds'
 * texture there (cloudNoise): fog where the ground is under the top (fading over EDGE_M, and at the fog area's
 * edges), else overcast as cloud cover, mottled, its edge ragged rather than a straight line.
 */
export function fogPixel(height: number, at: FogAt, tiles: FogTiles, noise: number, tone: FogTone): [number, number, number, number] {
  const under = Math.min(1, Math.max(0, (at.top_m - height) / EDGE_M))
  const fog = tiles === 'all' ? under * Math.min(1, Math.max(0, (at.fog - 0.25) * 2)) : 0
  if (fog > 0.01) return [...tone.fog, Math.round(255 * tone.fogAlpha * fog)]
  const cover = smoothstep(0.25, 0.75, at.overcast + 0.6 * (noise - 0.5)) // the noise frays its edges
  if (cover < 0.01) return [0, 0, 0, 0]
  const shade = smoothstep(0.3, 0.75, noise) // brighter tops, greyer hollows
  const mix = (k: number) => Math.round(tone.overcastShade[k] + (tone.overcastLight[k] - tone.overcastShade[k]) * shade)
  return [mix(0), mix(1), mix(2), Math.round(255 * tone.overcastAlpha * cover * (0.8 + 0.2 * shade))]
}

/**
 * What a point has, for the tiles: fogNear, its overcast faded out at the grid's edges along a wavy line (CLOUD_EDGE)
 * instead of fogNear's straight one, so an overcast day has no rectangle around Switzerland
 */
export function tileAt(grid: FogGrid, lon: number, lat: number): FogAt {
  const at = fogNear(grid, lon, lat)
  const straight = gridEdge(grid.box, lon, lat)
  if (at.overcast === 0 || straight === 0) return at
  const wave = cloudNoise(lon * 0.7 + 3, lat * 0.7 + 7) // bends of ~15-35 km
  const wavy = smoothstep(0, 1, (edgeCells(grid.box, lon, lat) - 2 + 2 * CLOUD_EDGE * (wave - 0.5)) / CLOUD_EDGE)
  return { ...at, overcast: (at.overcast / straight) * wavy }
}
const CLOUD_EDGE = 10 // cells (~1 km) over which the overcast fades out at the grid's edges, the line moved by up to as much

/** A tile's pixels from its ground heights (row by row, SIZE × SIZE) and the fog grid */
export function fogTile(heights: Float32Array, z: number, x: number, y: number, grid: FogGrid, tiles: FogTiles, tone: FogTone): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(SIZE * SIZE * 4)
  const n = 2 ** z
  const lons = Array.from({ length: SIZE }, (_, c) => ((x + (c + 0.5) / SIZE) / n) * 360 - 180)
  for (let r = 0; r < SIZE; r++) {
    const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + (r + 0.5) / SIZE)) / n))) * 180) / Math.PI
    for (let c = 0; c < SIZE; c++) {
      const i = r * SIZE + c
      out.set(fogPixel(heights[i], tileAt(grid, lons[c], lat), tiles, cloudNoise(lons[c], lat), tone), i * 4)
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

/** A 256 px tile's pixels (RGBA, unpremultiplied) */
export async function pixels(url: string, signal: AbortSignal): Promise<Uint8ClampedArray> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`${url}: ${response.status}`)
  const bitmap = await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' })
  const canvas = new OffscreenCanvas(SIZE, SIZE)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(bitmap, 0, 0, SIZE, SIZE)
  return ctx.getImageData(0, 0, SIZE, SIZE).data
}

// fog://<hour's file>/<all|overcast>/<tone>/{z}/{x}/{y}: a tile made here
// (each tile in the loading indicator while it's made, as "Fog map", the forecast's download too)
maplibregl.addProtocol('fog', async (params, abort) => {
  const [file, tiles, tone, z, x, y] = params.url.slice('fog://'.length).split('/')
  const hour = index?.hours.find((h) => h.file === file)
  if (!index || !hour) return { data: await empty() } // the source before an hour is chosen
  const forecast = index
  const tile = async () => {
    const [grid, ground] = await Promise.all([
      fetchFogGrid(forecast, hour),
      pixels(TERRAIN.tiles.replace('{z}', z).replace('{x}', x).replace('{y}', y), abort.signal),
    ])
    const canvas = new OffscreenCanvas(SIZE, SIZE)
    canvas.getContext('2d')!.putImageData(new ImageData(fogTile(terrarium(ground), +z, +x, +y, grid, tiles as FogTiles, toneById(tone)), SIZE), 0, 0)
    return (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer()
  }
  return { data: await track('Fog map', tile()) }
})

let blank: Promise<ArrayBuffer> | null = null
/** An empty PNG tile */
export const empty = () => {
  if (!blank) {
    const canvas = new OffscreenCanvas(1, 1)
    canvas.getContext('2d') // a canvas without a context can't be encoded
    blank = canvas.convertToBlob({ type: 'image/png' }).then((b) => b.arrayBuffer())
  }
  return blank
}

export function addFog({ map }: LayerContext) {
  map.addSource(ID, { type: 'raster', tiles: ['fog://none/all/mid/{z}/{x}/{y}'], tileSize: SIZE, maxzoom: MAXZOOM, bounds: SWISS_BOUNDS, attribution: 'Fog: MeteoSwiss' })
  addLayer(map, { id: ID, type: 'raster', source: ID, layout: { visibility: 'none' }, paint: { 'raster-opacity': 1, 'raster-fade-duration': 0 } })
}

/** Shows the fog of an hour (none: hidden), in the base map's tone; in 3D the overcast cloud cover, the sea of fog and the cloud deck. Returns the undo. */
export function setFog(map: maplibregl.Map, forecast: FogIndex | null, hour: FogHour | null, terrain: boolean, tone: FogTone): (() => void) | undefined {
  if (forecast && hour) {
    index = forecast
    const url = `fog://${hour.file}/${terrain ? 'overcast' : 'all'}/${tone.id}/{z}/{x}/{y}`
    const source = map.getSource<maplibregl.RasterTileSource>(ID)
    if (source && source.tiles?.[0] !== url) source.setTiles([url])
  }
  map.setLayoutProperty(ID, 'visibility', forecast && hour ? 'visible' : 'none')
  if (!forecast || !hour || !terrain) return
  let undo: (() => void) | null = null
  let gone = false
  const deck = fetchDeckGrid(forecast, hour)?.catch(() => null) ?? Promise.resolve(null) // no deck: the fog alone
  Promise.all([fetchFogGrid(forecast, hour), deck])
    .then(([grid, clouds]) => {
      if (!gone) undo = showFogSea(map, grid, clouds, TERRAIN.exaggeration, tone)
    })
    .catch(() => {}) // no sea of fog: the map stays as it is
  return () => {
    gone = true
    undo?.()
  }
}
