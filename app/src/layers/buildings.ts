// 3D buildings: swisstopo's base map buildings (vectortiles.geo.admin.ch, the `building` layer of the tiles the light
// and winter maps already load) raised to their height (render_height, from render_min_height for the parts that
// hang over the ground). Flat roofs, no roof shapes. A switch in Layers' Base Maps section, in every activity, like the
// canton borders; it shows from zoom 14, rising from the ground between 14 and 15.

import type * as maplibregl from 'maplibre-gl'
import { HIDDEN, show, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { addLayer } from '../ui/map/layerOrder'

export const BUILDINGS_ID = 'buildings'
export const BUILDINGS: Overlay = { id: BUILDINGS_ID, label: '3D buildings', minzoom: 14, opacity: 1 }

// The light map's source (its style.json's name for ch.swisstopo.base.vt): shared, so its tiles load once
const BASE_SOURCE = 'base_v1.0.0'
const BASE_TILES = 'https://vectortiles.geo.admin.ch/tiles/ch.swisstopo.base.vt/v1.0.0/tiles.json'
const LAYER = 'buildings-3d'

export function addBuildings({ map }: LayerContext) {
  // The light style didn't load (its source missing): the same tiles, of our own
  const source = map.getSource(BASE_SOURCE) ? BASE_SOURCE : 'buildings'
  if (source === 'buildings') map.addSource(source, { type: 'vector', url: BASE_TILES, attribution: '© swisstopo' })
  const rise = (prop: string): maplibregl.ExpressionSpecification =>
    ['interpolate', ['linear'], ['zoom'], 14, 0, 15, ['coalesce', ['get', prop], 0]]
  addLayer(map, {
    id: LAYER,
    type: 'fill-extrusion',
    source,
    'source-layer': 'building',
    minzoom: BUILDINGS.minzoom,
    layout: HIDDEN,
    paint: {
      // the light map's building grey, a shade warmer so the walls read against it
      'fill-extrusion-color': 'hsl(30, 8%, 82%)',
      'fill-extrusion-height': rise('render_height'),
      'fill-extrusion-base': rise('render_min_height'),
      'fill-extrusion-opacity': 0.9,
      'fill-extrusion-vertical-gradient': true,
    },
  })
}

export const showBuildings = (map: maplibregl.Map, on: boolean) => show(map, LAYER, on)
