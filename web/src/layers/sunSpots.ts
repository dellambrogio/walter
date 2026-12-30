// Sunlight: where the forecast has sun at the hour shown, a soft warm light on the map, as patches of sunshine seen
// from above: between the clouds, and above the sea of fog. Made in the browser, as the fog's tiles (fog.ts; sunTile.ts, in Web Workers): each pixel
// from MeteoSwiss's cloud cover there (ICON-CH1 and ICON-CH2, the Clouds layer's grid: low, mid and high), and its
// ground height (the 3D terrain's tiles) against the fog top (the Fog layer's grid), so the peaks that rise out of the
// fog are lit while the valleys under it aren't. Fainter as the sun gets low (none once it has set).
// No god rays in 3D: a map's symbols must not be photo-realistic, and a sky with structure draws the eye from the map
// (cartography skill, symbols-3d.md: Häberling 5 and 17). The light is a wash of the light-and-shade theme, over the
// ground's colour and under everything drawn on it (walter.md).

import * as maplibregl from 'maplibre-gl'
import { fetchCloudsGrid, fetchFogGrid, type CloudsHour, type CloudsIndex, type FogHour, type FogIndex } from '../data_providers/meteoswiss/api'
import { SWISS_BOUNDS, TERRAIN } from '../basemap/basemaps'
import { addLayer } from '../ui/map/layerOrder'
import { track } from '../ui/shared/loading'
import type { LayerContext } from './common'
import { empty, tileBlob } from './fog'
import type { Overlay } from './overlays'
import type { Request } from './sun.worker'
import { smoothstep, SUN_TILE_SIZE as SIZE } from './sunTile'
import { workerPool } from './workerPool'

export const SUNLIGHT: Overlay = { id: 'sunlight', label: 'Sunlight', minzoom: 0, opacity: 1, attribution: 'Sunlight: MeteoSwiss' }

const ID = 'sun-spots'
const MAXZOOM = 12 // the forecast's cells are ~1-2 km: finer tiles only for the peaks above the fog

/** The light's strength with the sun at an altitude (degrees): none below the horizon, a third with the sun on it,
 *  full from 15° */
export const sunStrength = (altitude: number) => (altitude <= 0 ? 0 : 0.35 + 0.65 * smoothstep(0, 15, altitude))

const makeTile = workerPool<Request>(() => new Worker(new URL('./sun.worker.ts', import.meta.url), { type: 'module' }), 'Sunlight failed')

/** What the tiles are made from (set by setSunSpots) */
type Shown = { clouds: CloudsIndex; cloudsHour: CloudsHour; fog: FogIndex | null; fogHour: FogHour | null }
let shown: Shown | null = null

// sun://<clouds hour's file>/<fog hour's file or none>/{z}/{x}/{y}: a tile made in a Web Worker
// (sun.worker.ts; in the loading indicator as "Sunlight map")
maplibregl.addProtocol('sun', async (params, abort) => {
  const [file, fogFile, z, x, y] = params.url.slice('sun://'.length).split('/')
  const now = shown
  if (!now || now.cloudsHour.file !== file) return { data: await empty() }
  const tile = async () => {
    const fogGrid = now.fog && now.fogHour && now.fogHour.file === fogFile ? fetchFogGrid(now.fog, now.fogHour).catch(() => null) : Promise.resolve(null)
    const [clouds, fog, ground] = await Promise.all([
      fetchCloudsGrid(now.clouds, now.cloudsHour),
      fogGrid,
      tileBlob(TERRAIN.tiles.replace('{z}', z).replace('{x}', x).replace('{y}', y), abort.signal),
    ])
    const { box, low, mid, high } = clouds
    return makeTile({ key: `${file}/${fogFile}/${fog ? 'fog' : 'none'}`, clouds: { box, low, mid, high }, fog, ground, z: +z, x: +x, y: +y }, abort.signal)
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
