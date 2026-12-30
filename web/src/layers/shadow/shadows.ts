// The mountains' cast shadows for the sun at the time picked under the dock's calendar: map tiles made in Web
// Workers (shadow.worker.ts), sunshadow://<azimuth>/<altitude>/{z}/{x}/{y}. The sun is rounded (1° of azimuth,
// ½° of altitude) so a nudge of the slider reuses the tiles; a new sun's tiles replace the old ones as they come.

import * as maplibregl from 'maplibre-gl'
import { SWISS_BOUNDS } from '../../basemap/basemaps'
import { addLayer } from '../../ui/map/layerOrder'
import type { LayerContext } from '../common'
import { track } from '../../ui/shared/loading'
import { workerPool } from '../workerPool'
import type { Request } from './shadow.worker'

const ID = 'sun-cast'
const compute = workerPool<Request>(() => new Worker(new URL('./shadow.worker.ts', import.meta.url), { type: 'module' }), 'Shadow failed')

maplibregl.addProtocol('sunshadow', async (params, abort) => {
  const [azimuth, altitude, z, x, y] = params.url.slice('sunshadow://'.length).split('/').map(Number)
  return { data: await track('Shadows', compute({ z, x, y, azimuth, altitude }, abort.signal)) }
})

export function addShadows({ map }: LayerContext) {
  map.addSource(ID, { type: 'raster', tiles: ['sunshadow://180/30/{z}/{x}/{y}'], tileSize: 256, minzoom: 7, maxzoom: 13, bounds: SWISS_BOUNDS })
  addLayer(map, { id: ID, type: 'raster', source: ID, layout: { visibility: 'none' }, paint: { 'raster-fade-duration': 150 } })
}

/** Shows the shadows for a sun (none, or below the horizon: hidden); `strength` fades them in as the sun rises */
export function setShadows(map: maplibregl.Map, sun: { azimuth: number; altitude: number } | null, strength: number) {
  const on = !!sun && sun.altitude > 0 && strength > 0
  map.setLayoutProperty(ID, 'visibility', on ? 'visible' : 'none')
  if (!on) return
  const url = `sunshadow://${Math.round(sun.azimuth) % 360}/${Math.round(sun.altitude * 2) / 2}/{z}/{x}/{y}`
  const source = map.getSource<maplibregl.RasterTileSource>(ID)
  if (source && source.tiles?.[0] !== url) source.setTiles([url])
  map.setPaintProperty(ID, 'raster-opacity', strength)
}
