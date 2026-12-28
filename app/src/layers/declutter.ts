// The signs (stops, huts, places, webcams…) keep their distance: where two would touch, the more important one stays
// (the later in ui/map/layerOrder.ts, then by rank within a layer) and the other shows from a closer zoom. They're hidden, not
// moved, as a sign marks its spot. The distance is MapLibre's padding, 2 px around each sign and name: 4 px between two.
// From SIGNS_ALL_FROM on, flat, every sign shows.
// In 3D (cartography skill, symbols-3d.md: Häberling 12 and 14, Semmo et al.) they keep their size out to the horizon,
// where they pile into a band that hides them and the map: there they give way at every zoom. But not the webcams and the
// viewpoints: each has a zoom it shows from (data/webcam/levels.py), and giving way in a tilted view they came and went with
// every move of the map. Nor the stops close up, as near ones would go missing where they're wanted.

import type * as maplibregl from 'maplibre-gl'
import type { ExpressionSpecification } from 'maplibre-gl'
import { PLACES, VIEWPOINTS_LAYER } from './places'

/** Flat, the zoom from which every sign shows, touching or not */
export const SIGNS_ALL_FROM = 16
const STOPS = ['stops', 'stops-major']
const STOPS_ALL_FROM = 12 // in 3D: the zoom the bus and tram stops start at (stops.ts)
const LEVELLED = ['webcams', VIEWPOINTS_LAYER]
const POINTS = ['huts', 'centres', 'carsharing', ...PLACES.map((p) => `place-${p.id}`).filter((id) => id !== VIEWPOINTS_LAYER)]

const overlapFrom = (zoom: number): ExpressionSpecification => ['step', ['zoom'], false, zoom, true]

export function declutter(map: maplibregl.Map, tilted: boolean) {
  const set = (ids: string[], in3d: ExpressionSpecification | boolean) => {
    for (const id of ids) if (map.getLayer(id)) map.setLayoutProperty(id, 'icon-allow-overlap', tilted ? in3d : overlapFrom(SIGNS_ALL_FROM))
  }
  set(POINTS, false)
  set(STOPS, overlapFrom(STOPS_ALL_FROM))
  set(LEVELLED, true)
}
