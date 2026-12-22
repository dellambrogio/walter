// The point symbols in 3D (cartography skill, symbols-3d.md: Häberling 12 and 14, Semmo et al.): in a tilted view
// they keep their size out to the horizon, where they pile into a band that hides them and the map. While the
// terrain is on they stop overlapping, so the far ones that collide give way and the near ones stay; flat, they all
// show, as before.
// The webcams do so only zoomed out: they're few, and closer in they lost to the base map's labels and the other
// symbols, so zooming in made them disappear.

import type * as maplibregl from 'maplibre-gl'
import { PLACES } from './places'

const POINTS = ['stops', 'stops-major', 'huts', 'webcams', 'centres', ...PLACES.map((p) => `place-${p.id}`)]

const WEBCAMS_ALL_ZOOM = 10 // from here in, every webcam shows in 3D too

/** A point layer's icon-allow-overlap, flat or in 3D */
export function allowOverlap(id: string, tilted: boolean): boolean | maplibregl.ExpressionSpecification {
  if (!tilted) return true
  return id === 'webcams' ? ['step', ['zoom'], false, WEBCAMS_ALL_ZOOM, true] : false
}

export function declutter(map: maplibregl.Map, tilted: boolean) {
  for (const id of POINTS) if (map.getLayer(id)) map.setLayoutProperty(id, 'icon-allow-overlap', allowOverlap(id, tilted))
}
