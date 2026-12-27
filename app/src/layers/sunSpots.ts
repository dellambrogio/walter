// Sunlight: where the forecast has sun at the hour shown, a soft warm light on the map, as patches of sunshine seen
// from above: between the clouds, and above the sea of fog. Made in the browser, as the fog's tiles (fog.ts): each pixel
// from MeteoSwiss's cloud cover there (ICON-CH1 and ICON-CH2, the Clouds layer's grid: low, mid and high), and its
// ground height (the 3D terrain's tiles) against the fog top (the Fog layer's grid), so the peaks that rise out of the
// fog are lit while the valleys under it aren't. Fainter as the sun gets low (none once it has set).
// No god rays in 3D: a map's symbols must not be photo-realistic, and a sky with structure draws the eye from the map
// (cartography skill, symbols-3d.md: Häberling 5 and 17). The light is a wash of the light-and-shade theme, over the
// ground's colour and under everything drawn on it (walter.md).

import * as maplibregl from 'maplibre-gl'
import { fetchCloudsGrid, fetchFogGrid, fogNear, type CloudsGrid, type CloudsHour, type CloudsIndex, type FogAt, type FogGrid, type FogHour, type FogIndex } from '../data_providers/meteoswiss/api'
import { SWISS_BOUNDS, TERRAIN } from '../basemap/basemaps'
import { addLayer } from '../ui/map/layerOrder'
import { track } from '../ui/shared/loading'
import type { LayerContext } from './common'
import { empty, pixels } from './fog'
import { terrarium } from './fogTile'
import type { Overlay } from './overlays'

export const SUNLIGHT: Overlay = { id: 'sunlight', label: 'Sunlight', minzoom: 0, opacity: 1, attribution: 'Sunlight: MeteoSwiss' }

const ID = 'sun-spots'
const SIZE = 256
const MAXZOOM = 12 // the forecast's cells are ~1-2 km: finer tiles only for the peaks above the fog
/** The light's colour, a warm pale gold, and its strength in full sun with the sun high */
export const SUN_RGB = [255, 206, 92] as const
export const SUN_ALPHA = 0.36
/** The light fades out over this much height below the fog top */
const EDGE_M = 60
/** High clouds (cirrus) let this share of the sun through where they cover the whole sky */
const HIGH_THROUGH = 0.5
/** The light fades out over this many cells at the cloud grid's edges */
const EDGE_CELLS = 4

const smoothstep = (a: number, b: number, t: number) => {
  const x = Math.min(1, Math.max(0, (t - a) / (b - a)))
  return x * x * (3 - 2 * x)
}

const mercatorY = (lat: number) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360))

/** The cloud cover at a point, 0-1 per layer, blended between the four nearest cells (rows even in Mercator y);
 *  `edge` fades out at the grid's edges (0 outside) */
export type CoverAt = { low: number; mid: number; high: number; edge: number }

export function coverAt(grid: Pick<CloudsGrid, 'box' | 'low' | 'mid' | 'high'>, lon: number, lat: number): CoverAt {
  const { box } = grid
  const x = ((lon - box.west) / (box.east - box.west)) * box.width - 0.5
  const y = ((mercatorY(box.north) - mercatorY(lat)) / (mercatorY(box.north) - mercatorY(box.south))) * box.height - 0.5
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

/** The light's strength with the sun at an altitude (degrees): none below the horizon, a third with the sun on it,
 *  full from 15° */
export const sunStrength = (altitude: number) => (altitude <= 0 ? 0 : 0.35 + 0.65 * smoothstep(0, 15, altitude))

/** One pixel (RGBA, 0-255) for its sunshine (0-1); the sun's strength is the layer's opacity */
export function sunPixel(sun: number): [number, number, number, number] {
  const a = Math.round(255 * SUN_ALPHA * sun)
  return a < 1 ? [0, 0, 0, 0] : [SUN_RGB[0], SUN_RGB[1], SUN_RGB[2], a]
}

/** A tile's pixels from its ground heights (row by row, SIZE × SIZE), the cloud grid and the fog grid (null: none) */
export function sunTile(heights: Float32Array, z: number, x: number, y: number, clouds: CloudsGrid, fog: FogGrid | null): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(SIZE * SIZE * 4)
  const n = 2 ** z
  const lons = Array.from({ length: SIZE }, (_, c) => ((x + (c + 0.5) / SIZE) / n) * 360 - 180)
  for (let r = 0; r < SIZE; r++) {
    const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + (r + 0.5) / SIZE)) / n))) * 180) / Math.PI
    for (let c = 0; c < SIZE; c++) {
      const i = r * SIZE + c
      const sun = sunshine(coverAt(clouds, lons[c], lat), fog && fogNear(fog, lons[c], lat), heights[i])
      out.set(sunPixel(sun), i * 4)
    }
  }
  return out
}

/** What the tiles are made from (set by setSunSpots) */
type Shown = { clouds: CloudsIndex; cloudsHour: CloudsHour; fog: FogIndex | null; fogHour: FogHour | null }
let shown: Shown | null = null

// sun://<clouds hour's file>/<fog hour's file or none>/{z}/{x}/{y}: a tile made here (in the loading
// indicator as "Sunlight map")
maplibregl.addProtocol('sun', async (params, abort) => {
  const [file, fogFile, z, x, y] = params.url.slice('sun://'.length).split('/')
  const now = shown
  if (!now || now.cloudsHour.file !== file) return { data: await empty() }
  const tile = async () => {
    const fogGrid = now.fog && now.fogHour && now.fogHour.file === fogFile ? fetchFogGrid(now.fog, now.fogHour).catch(() => null) : Promise.resolve(null)
    const [clouds, fog, ground] = await Promise.all([
      fetchCloudsGrid(now.clouds, now.cloudsHour),
      fogGrid,
      pixels(TERRAIN.tiles.replace('{z}', z).replace('{x}', x).replace('{y}', y), abort.signal),
    ])
    const canvas = new OffscreenCanvas(SIZE, SIZE)
    canvas.getContext('2d')!.putImageData(new ImageData(sunTile(terrarium(ground), +z, +x, +y, clouds, fog), SIZE), 0, 0)
    return (await canvas.convertToBlob({ type: 'image/png' })).arrayBuffer()
  }
  return { data: await track('Sunlight map', tile()) }
})

export function addSunSpots({ map }: LayerContext) {
  map.addSource(ID, { type: 'raster', tiles: ['sun://none/none/{z}/{x}/{y}'], tileSize: SIZE, maxzoom: MAXZOOM, bounds: SWISS_BOUNDS, attribution: 'Sunlight: MeteoSwiss' })
  addLayer(map, { id: ID, type: 'raster', source: ID, layout: { visibility: 'none' }, paint: { 'raster-opacity': 1, 'raster-fade-duration': 0 } })
}

/** The forecast the layer shows: the Clouds layer's index and hour, the Fog layer's for the same hour (or none) and
 *  the sun's altitude then (degrees); null: hidden */
export type SunSpots = { clouds: CloudsIndex; cloudsHour: CloudsHour; fog: FogIndex | null; fogHour: FogHour | null; altitude: number }

/** Shows the sunlight of an hour (null or off: hidden) */
export function setSunSpots(map: maplibregl.Map, spots: SunSpots | null, on: boolean) {
  const strength = spots ? sunStrength(spots.altitude) : 0
  if (on && spots && strength > 0) {
    shown = { clouds: spots.clouds, cloudsHour: spots.cloudsHour, fog: spots.fog, fogHour: spots.fogHour }
    const url = `sun://${spots.cloudsHour.file}/${spots.fogHour?.file ?? 'none'}/{z}/{x}/{y}`
    const source = map.getSource<maplibregl.RasterTileSource>(ID)
    if (source && source.tiles?.[0] !== url) source.setTiles([url])
    map.setPaintProperty(ID, 'raster-opacity', strength)
  }
  map.setLayoutProperty(ID, 'visibility', on && spots && strength > 0 ? 'visible' : 'none')
}
