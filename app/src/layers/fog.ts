// The sea of fog (MeteoSwiss ICON-CH1 and ICON-CH2, data_providers/meteoswiss/fog.ts), for the day chosen above the map.
// 2D: map tiles made in the browser (fogTile.ts, in Web Workers): each pixel's ground height (the 3D terrain's tiles) against the fog top
// there; grey or white (fogTones.ts, by base map) under the fog, mottled cloud cover where it's overcast. 3D: the cloud cover only, draped; the fog
// itself is a surface at its top, and the overcast's clouds one at theirs (fogSea.ts).

import * as maplibregl from 'maplibre-gl'
import { fetchDeckGrid, fetchFogGrid, type FogHour, type FogIndex } from '../data_providers/meteoswiss/api'
import { SWISS_BOUNDS, TERRAIN } from '../basemap/basemaps'
import type { LayerContext } from './common'
import type { Overlay } from './overlays'
import { addLayer } from '../ui/map/layerOrder'
import { showFogSea } from './fogSea'
import { FOG_TILE_SIZE as SIZE, pixelsOf, type FogTiles } from './fogTile'
import type { FogTone } from './fogTones'
import type { Request } from './fog.worker'
import { workerPool } from './workerPool'
import { track } from '../ui/shared/loading'

export const FOG: Overlay = { id: 'fog', label: 'Fog', minzoom: 0, opacity: 1, attribution: 'Fog: MeteoSwiss' }

const ID = 'overlay-fog'
const MAXZOOM = 13 // ~13 m a pixel: finer than the terrain (~30 m); MapLibre scales them up past it

let index: FogIndex | null = null // the forecast the tiles are made from (set by setFog)

/** A 256 px tile's pixels (RGBA, unpremultiplied) */
export async function pixels(url: string, signal: AbortSignal): Promise<Uint8ClampedArray> {
  return pixelsOf(await tileBlob(url, signal))
}

async function tileBlob(url: string, signal: AbortSignal): Promise<Blob> {
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error(`${url}: ${response.status}`)
  return response.blob()
}

const makeTile = workerPool<Request>(() => new Worker(new URL('./fog.worker.ts', import.meta.url), { type: 'module' }), 'Fog failed')

// fog://<hour's file>/<all|overcast>/<tone>/{z}/{x}/{y}: a tile made in a Web Worker (fog.worker.ts)
// (each tile in the loading indicator while it's made, as "Fog map", the forecast's download too)
maplibregl.addProtocol('fog', async (params, abort) => {
  const [file, tiles, tone, z, x, y] = params.url.slice('fog://'.length).split('/')
  const hour = index?.hours.find((h) => h.file === file)
  if (!index || !hour) return { data: await empty() } // the source before an hour is chosen
  const forecast = index
  const tile = async () => {
    const [grid, ground] = await Promise.all([
      fetchFogGrid(forecast, hour),
      tileBlob(TERRAIN.tiles.replace('{z}', z).replace('{x}', x).replace('{y}', y), abort.signal),
    ])
    return makeTile({ file, grid, ground, z: +z, x: +x, y: +y, tiles: tiles as FogTiles, tone }, abort.signal)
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
