// The point symbols in 3D (cartography skill, symbols-3d.md: Häberling 12 and 14, Semmo et al.): in a tilted view
// they keep their size out to the horizon, where they pile into a band that hides them and the map. While the
// terrain is on they stop overlapping, so the far ones that collide give way and the near ones stay; flat, they all
// show, as before.
// Not the webcams and the viewpoints: each has a zoom it shows from (data/webcam/levels.py), which keeps them apart. Giving way here to the place
// names and the other symbols, they came and went with every move of the map.
// Nor the stops close up: the base map has a label of its own at every station and bus stop (some of them see-through),
// which always wins, so near ones went missing with nothing drawn in their place. Further out they still give way.

import type * as maplibregl from 'maplibre-gl'
import type { ExpressionSpecification } from 'maplibre-gl'
import { PLACES, VIEWPOINTS_LAYER } from './places'

const STOPS = ['stops', 'stops-major']
const STOPS_ALL_FROM = 12 // the zoom the bus and tram stops start at (stops.ts)
const POINTS = ['huts', 'centres', ...PLACES.map((p) => `place-${p.id}`).filter((id) => id !== VIEWPOINTS_LAYER)]

export function declutter(map: maplibregl.Map, tilted: boolean) {
  for (const id of POINTS) if (map.getLayer(id)) map.setLayoutProperty(id, 'icon-allow-overlap', !tilted)
  const stops: ExpressionSpecification | boolean = tilted ? ['step', ['zoom'], false, STOPS_ALL_FROM, true] : true
  for (const id of STOPS) if (map.getLayer(id)) map.setLayoutProperty(id, 'icon-allow-overlap', stops)
}
