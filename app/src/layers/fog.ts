// The sea of fog (MeteoSwiss ICON-CH1 and ICON-CH2, data_providers/meteoswiss/fog.ts), for the day chosen above the map.
// 2D: map tiles made in the browser: each pixel's ground height (the 3D terrain's tiles) against the fog top
// there; grey or white (fogTones.ts, by base map) under the fog, mottled cloud cover where it's overcast. 3D: the cloud cover only, draped; the fog
// itself is a surface at its top, and the overcast's clouds one at theirs (fogSea.ts).

import * as maplibregl from 'maplibre-gl'
import { fetchDeckGrid, fetchFogGrid, fogNear, gridEdge, type FogAt, type FogGrid, type FogHour, type FogIndex } from '../data_providers/meteoswiss/api'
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
 * edges), else overcast as cloud cover, mottled, its edge ragged rather than a straight line. Where the two meet
 * they blend into each other (`mix`), with no gap between them.
 */
export function fogPixel(height: number, at: FogAt, tiles: FogTiles, noise: number, tone: FogTone): [number, number, number, number] {
  const under = tiles === 'all' ? Math.min(1, Math.max(0, (at.top_m - height) / EDGE_M)) : 0
  const share = at.fog * under
  const shade = smoothstep(0.3, 0.75, noise) // brighter tops, greyer hollows
  const cloud = [0, 1, 2].map((k) => tone.overcastShade[k] + (tone.overcastLight[k] - tone.overcastShade[k]) * shade)
  const cloudAlpha = tone.overcastAlpha * (0.8 + 0.2 * shade)
  // How much is covered: by the fog alone, and by the overcast with the fog beside it (the noise frays its edges)
  const fog = under * Math.min(1, Math.max(0, (at.fog - 0.25) * 2))
  const cover = at.overcast > 0 ? smoothstep(0.25, 0.75, at.overcast + share + 0.6 * (noise - 0.5) * (1 - share)) : 0
  const shown = Math.max(fog, cover)
  if (shown < 0.01) return [0, 0, 0, 0]
  // How much of that is fog, by the blurred mix around, the line between them moved by the noise
  const mix = at.mix ?? (share > 0 ? share / (share + at.overcast) : 0)
  const foggy = at.overcast === 0 && mix > 0.99 ? 1 : under * smoothstep(0.2, 0.8, mix + 0.3 * (noise - 0.5))
  const blend = (a: number, b: number) => a + (b - a) * foggy
  return [Math.round(blend(cloud[0], tone.fog[0])), Math.round(blend(cloud[1], tone.fog[1])), Math.round(blend(cloud[2], tone.fog[2])), Math.round(255 * blend(cloudAlpha, tone.fogAlpha) * shown)]
}

// Switzerland's outline, roughly: its outermost corners (lon, lat), clockwise from Geneva, nothing hollow between them
const OUTLINE = [
  [5.94, 46.12], [6.05, 46.6], [6.85, 47.4], [7.0, 47.52], [8.56, 47.82], [9.2, 47.68], [9.65, 47.5], [10.4, 47.02], [10.5, 46.96],
  [10.51, 46.6], [10.19, 46.22], [9.04, 45.81], [7.1, 45.84],
]
const KM: [number, number] = [76, 111] // ~km a degree of longitude and latitude in Switzerland
const outline = OUTLINE.map(([lon, lat]) => [lon * KM[0], lat * KM[1]])

/** How far a point is outside Switzerland's rough outline, ~km (0 inside) */
export function kmOutside(lon: number, lat: number): number {
  const x = lon * KM[0], y = lat * KM[1]
  let inside = true, nearest = Infinity
  for (let i = 0; i < outline.length; i++) {
    const [ax, ay] = outline[i], [bx, by] = outline[(i + 1) % outline.length]
    const dx = bx - ax, dy = by - ay
    if (dx * (y - ay) - dy * (x - ax) > 0) inside = false // left of a clockwise side
    const t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
    nearest = Math.min(nearest, Math.hypot(x - ax - t * dx, y - ay - t * dy))
  }
  return inside ? 0 : nearest
}

/**
 * How much of the fog and the overcast is drawn at a point, 0-1: all of it over Switzerland, fading out around the
 * country's own shape along a wavy line, so a foggy or overcast day has no rectangle around it. None from RIM_KM
 * out, which is still inside the forecast's area (fog.py's grid). `out`: its kmOutside, when it's known already.
 */
export function rim(lon: number, lat: number, out = kmOutside(lon, lat)): number {
  if (out === 0) return 1
  if (out >= RIM_KM) return 0
  const wave = cloudNoise(lon * 0.7 + 3, lat * 0.7 + 7) // bends of ~15-35 km
  return smoothstep(0, 1, (RIM_KM - RIM_WAVE_KM * wave - out) / (RIM_KM - RIM_WAVE_KM))
}
const RIM_KM = 44
const RIM_WAVE_KM = 16 // of them, how far the line where the fog ends moves in and out

const lonAt = (x: number, z: number) => (x / 2 ** z) * 360 - 180
const latAt = (y: number, z: number) => (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 2 ** z))) * 180) / Math.PI

/**
 * kmOutside for a tile's pixels (column, row): worked out only every few pixels (at most OUTSIDE_KM apart) and blended
 * between, as it's slow and changes evenly. The points are on the tile's edges too, so neighbouring tiles agree.
 */
export function tileOutside(z: number, x: number, y: number): (c: number, r: number) => number {
  const pixelKm = ((360 / 2 ** z) * KM[0]) / SIZE
  let step = 32
  while (step > 1 && step * pixelKm > OUTSIDE_KM) step /= 2
  const side = SIZE / step + 1
  const km = new Float32Array(side * side)
  for (let j = 0; j < side; j++) {
    const lat = latAt(y + (j * step) / SIZE, z)
    for (let i = 0; i < side; i++) km[j * side + i] = kmOutside(lonAt(x + (i * step) / SIZE, z), lat)
  }
  return (c, r) => {
    const u = (c + 0.5) / step, v = (r + 0.5) / step
    const i = Math.floor(u), j = Math.floor(v)
    const fu = u - i, fv = v - j, k = j * side + i
    return (km[k] * (1 - fu) + km[k + 1] * fu) * (1 - fv) + (km[k + side] * (1 - fu) + km[k + side + 1] * fu) * fv
  }
}
const OUTSIDE_KM = 4

/** What a point has, for the tiles: fogNear without its own short, straight fade at the grid's edges (rim is the fade) */
export function tileAt(grid: FogGrid, lon: number, lat: number): FogAt {
  const at = fogNear(grid, lon, lat)
  const straight = gridEdge(grid.box, lon, lat)
  return straight === 0 || straight === 1 ? at : { ...at, fog: at.fog / straight, overcast: at.overcast / straight }
}

/** A tile's pixels from its ground heights (row by row, SIZE × SIZE) and the fog grid */
export function fogTile(heights: Float32Array, z: number, x: number, y: number, grid: FogGrid, tiles: FogTiles, tone: FogTone): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(SIZE * SIZE * 4)
  const lons = Array.from({ length: SIZE }, (_, c) => lonAt(x + (c + 0.5) / SIZE, z))
  const outside = tileOutside(z, x, y)
  for (let r = 0; r < SIZE; r++) {
    const lat = latAt(y + (r + 0.5) / SIZE, z)
    for (let c = 0; c < SIZE; c++) {
      const i = r * SIZE + c
      const shown = rim(lons[c], lat, outside(c, r))
      if (shown === 0) continue
      const at = tileAt(grid, lons[c], lat)
      if (at.fog === 0 && at.overcast === 0) continue
      const [red, green, blue, alpha] = fogPixel(heights[i], at, tiles, cloudNoise(lons[c], lat), tone)
      out.set([red, green, blue, Math.round(alpha * shown)], i * 4)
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
