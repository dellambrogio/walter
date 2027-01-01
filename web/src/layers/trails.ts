// What bears on walking the hiking trails, as federal map tiles (the Hiking trails group, with the trails
// themselves, our own lines: trailLines.ts): the closures and
// detours the cantons report (WMS, the only one; a click asks what a closure is), slopes steeper than 30°,
// the wildlife areas (rest zones and game reserves), the alps with livestock guardian dogs (summer) and the Swiss
// Parks (parks of national importance and the Swiss National Park), the forest (swissTLM3D), its tree types and
// its height (FOEN's National Forest Inventory: conifers to broadleaves; how tall the trees and bushes are). The map draws them; only the closures' clicks are ours.

import type * as maplibregl from 'maplibre-gl'
import { wmts } from '../basemap/basemaps'
import { CLOSURES_LAYER, RIDE_CLOSURES_LAYERS, fetchClosuresAt, type Closure } from '../data_providers/geoadmin/api'
import type { LayerContext } from './common'
import type { Overlay } from './overlays'
import { ownFeatureAt, sportTrailAt, stageAt } from './stages'
import { TRAILS } from './trailLines'

/** WMS map tiles from wms.geo.admin.ch, for layers that have no WMTS */
const wms = (layer: string) =>
  `https://wms.geo.admin.ch/?SERVICE=WMS&VERSION=1.3.0&REQUEST=GetMap&FORMAT=image/png&TRANSPARENT=true&LAYERS=${layer}&STYLES=&CRS=EPSG:3857&WIDTH=256&HEIGHT=256&BBOX={bbox-epsg-3857}`

export const CLOSURES: Overlay = {
  id: 'closures',
  label: 'Closures & detours',
  tiles: wms(CLOSURES_LAYER),
  minzoom: 8,
  opacity: 1,
  attribution: '© FEDRO / SwitzerlandMobility',
}

/** The same, on SchweizMobil's cycling and mountain bike routes (the skating routes', not drawn, are only on a route's card) */
const RIDE_CLOSURES_DRAWN = [RIDE_CLOSURES_LAYERS.cycling, RIDE_CLOSURES_LAYERS.mtb]
export const RIDE_CLOSURES: Overlay = {
  id: 'rideclosures',
  label: 'Closures',
  tiles: wms(RIDE_CLOSURES_DRAWN.join(',')),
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

// swisstopo's snowshoe routes, made with the Swiss Alpine Club: tours in the mountains, beside SchweizMobil's signposted
// trails (stages.ts). In the tiles' own colour
export const SNOWSHOE_ROUTES_COLOR = '#008a79'
export const SNOWSHOE_ROUTES: Overlay = {
  id: 'snowshoeroutes',
  label: 'Snowshoe tours (swisstopo)',
  tiles: wmts('ch.swisstopo-karto.schneeschuhrouten', 'png'),
  minzoom: 8,
  opacity: 1,
  attribution: '© swisstopo / SAC',
}

/** Its ski touring routes, from the same source: not ski slopes */
export const SKI_ROUTES_COLOR = '#0033ff'
export const SKI_ROUTES: Overlay = { ...SNOWSHOE_ROUTES, id: 'skiroutes', label: 'Ski tours (swisstopo)', tiles: wmts('ch.swisstopo-karto.skitouren', 'png') }

export const WILDLIFE: Overlay = {
  id: 'wildlife',
  label: 'Wildlife areas',
  tiles: wmts('ch.bafu.wrz-wildruhezonen_portal', 'png'),
  minzoom: 8,
  opacity: 0.6,
  attribution: '© FOEN',
}

// The alps where herd protection dogs guard the flocks in summer (FOEN, from the cantons): go round the flock,
// calmly, and don't pet the dogs
export const DOGS: Overlay = {
  id: 'dogs',
  label: 'Guardian dogs',
  tiles: wmts('ch.bafu.alpweiden-herdenschutzhunde', 'png'),
  minzoom: 9,
  opacity: 0.7,
  attribution: '© FOEN',
}

// The parks of national importance: their zones (core, transition, nature discovery park; regional nature parks),
// the Swiss National Park among them
export const PARKS: Overlay = {
  id: 'parks',
  label: 'Swiss Parks',
  tiles: wmts('ch.bafu.schutzgebiete-paerke_nationaler_bedeutung', 'png'),
  minzoom: 7,
  opacity: 0.45,
  attribution: '© FOEN',
}

// The forest as swisstopo's landscape model has it: a green wash, for where a walk goes through woods
export const FOREST: Overlay = {
  id: 'forest',
  label: 'Forest',
  tiles: wmts('ch.swisstopo.swisstlm3d-wald', 'png'),
  minzoom: 8,
  opacity: 0.4,
}

// The forest's mix of trees (National Forest Inventory, from aerial and satellite images): dark blue-green where it's
// conifers, bright green where it's broadleaves, the shades between for the mix (the autumn colours, the shade)
export const TREES: Overlay = {
  id: 'trees',
  label: 'Tree types',
  tiles: wmts('ch.bafu.landesforstinventar-waldmischungsgrad', 'png'),
  minzoom: 8,
  opacity: 0.6,
  attribution: '© FOEN / WSL',
}

// How tall the vegetation stands (National Forest Inventory, from aerial images' stereo): pale yellow for bushes of a
// metre or two, greens for trees, dark teal for the tallest (40 to 65 m): open ground, scrub or high forest
export const VEGETATION: Overlay = {
  id: 'vegetation',
  label: 'Vegetation height',
  tiles: wmts('ch.bafu.landesforstinventar-vegetationshoehenmodell', 'png'),
  minzoom: 8,
  opacity: 0.6,
  attribution: '© FOEN / WSL',
}

/** The overlays of the Hiking trails group, in its order */
export const TRAIL_OVERLAYS = [TRAILS, CLOSURES, SKI_ROUTES, SNOWSHOE_ROUTES, STEEP, WILDLIFE, DOGS, PARKS, FOREST, TREES, VEGETATION]

/** overlays: the closure layers that were on */
export type ClosurePick = { overlays: string[]; closures: Closure[]; lon: number; lat: number }

/** A click on the map with the closures on asks geo.admin.ch what is there (nothing opens if nothing is),
 *  unless a stage, one of My Hikes or one of our points is there: those open their own panel */
export function addClosures(ctx: LayerContext, events: { onSelect: (pick: ClosurePick) => void }) {
  const { map } = ctx
  let pending: AbortController | null = null
  map.on('click', (e) => {
    pending?.abort()
    pending = null
    const shown = closuresShown(map)
    if (ctx.busy() || !shown.length || stageAt(map, e.point) || ownFeatureAt(map, e.point) || sportTrailAt(map, e.point)) return
    const b = map.getBounds()
    const canvas = map.getCanvas()
    const controller = (pending = new AbortController())
    fetchClosuresAt(shown.flatMap((id) => CLOSURE_LAYERS[id]), [e.lngLat.lng, e.lngLat.lat], [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()], [canvas.clientWidth, canvas.clientHeight], controller.signal)
      .then((closures) => closures.length && events.onSelect({ overlays: shown, closures, lon: e.lngLat.lng, lat: e.lngLat.lat }))
      .catch(() => {}) // aborted by the next click, or geo.admin.ch not reachable: the click just does nothing
  })
}

const CLOSURE_LAYERS: Record<string, string[]> = { [CLOSURES.id]: [CLOSURES_LAYER], [RIDE_CLOSURES.id]: RIDE_CLOSURES_DRAWN }

const closuresShown = (map: maplibregl.Map) =>
  [CLOSURES, RIDE_CLOSURES].filter((o) => map.getLayoutProperty(`overlay-${o.id}`, 'visibility') === 'visible' && map.getZoom() >= o.minzoom).map((o) => o.id)
