// The hiking trails and what bears on walking them, as federal map tiles (the dock's Hiking trails group):
// the trails themselves (swissTLM3D, yellow, red-white and blue-white as signposted), the closures and
// detours the cantons report (WMS, the only one; a click asks what a closure is), slopes steeper than 30°
// and the wildlife areas (rest zones and game reserves). The map draws them; only the closures' clicks are ours.

import type maplibregl from 'maplibre-gl'
import { wmts } from '../basemap/basemaps'
import { CLOSURES_LAYER, fetchClosuresAt, type Closure } from '../data_providers/geoadmin/api'
import type { LayerContext } from './common'
import type { Overlay } from './overlays'
import { ownFeatureAt, stageAt } from './stages'

/** WMS map tiles from wms.geo.admin.ch, for layers that have no WMTS */
const wms = (layer: string) =>
  `https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&FORMAT=image/png&TRANSPARENT=true&LAYERS=${layer}&STYLES=&CRS=EPSG:3857&WIDTH=256&HEIGHT=256&BBOX={bbox-epsg-3857}`

export const TRAILS: Overlay = {
  id: 'trails',
  label: 'Hiking trails',
  tiles: wmts('ch.swisstopo.swisstlm3d-wanderwege', 'png'),
  minzoom: 11,
  opacity: 0.7,
}

export const CLOSURES: Overlay = {
  id: 'closures',
  label: 'Closures & detours',
  tiles: wms(CLOSURES_LAYER),
  minzoom: 8,
  opacity: 1,
  attribution: '© FEDRO / SwitzerlandMobility',
}

export const STEEP: Overlay = {
  id: 'steep',
  label: 'Slopes over 30°',
  tiles: wmts('ch.swisstopo.hangneigung-ueber_30', 'png'),
  minzoom: 11,
  opacity: 0.5,
}

export const WILDLIFE: Overlay = {
  id: 'wildlife',
  label: 'Wildlife areas',
  tiles: wmts('ch.bafu.wrz-wildruhezonen_portal', 'png'),
  minzoom: 8,
  opacity: 0.6,
  attribution: '© FOEN',
}

/** The overlays of the dock's Hiking trails group, in its order */
export const TRAIL_OVERLAYS = [TRAILS, CLOSURES, STEEP, WILDLIFE]

export type ClosurePick = { closures: Closure[]; lon: number; lat: number }

/** A click on the map with the closures on asks geo.admin.ch what is there (nothing opens if nothing is),
 *  unless a stage, one of My Hikes or one of our points is there: those open their own panel */
export function addClosures(ctx: LayerContext, events: { onSelect: (pick: ClosurePick) => void }) {
  const { map } = ctx
  let pending: AbortController | null = null
  map.on('click', (e) => {
    pending?.abort()
    pending = null
    if (ctx.drawing() || !closuresShown(map) || stageAt(map, e.point) || ownFeatureAt(map, e.point)) return
    const b = map.getBounds()
    const canvas = map.getCanvas()
    const controller = (pending = new AbortController())
    fetchClosuresAt([e.lngLat.lng, e.lngLat.lat], [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], [canvas.clientWidth, canvas.clientHeight], controller.signal)
      .then((closures) => closures.length && events.onSelect({ closures, lon: e.lngLat.lng, lat: e.lngLat.lat }))
      .catch(() => {}) // aborted by the next click, or geo.admin.ch not reachable: the click just does nothing
  })
}

const closuresShown = (map: maplibregl.Map) =>
  map.getLayoutProperty(`overlay-${CLOSURES.id}`, 'visibility') === 'visible' && map.getZoom() >= CLOSURES.minzoom
