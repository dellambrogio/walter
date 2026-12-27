// Preview's marker (spec R10): the hiker, larger than the trip's miniature ones, on a light disc ringed in the trip's
// colour (magenta is the user's own hikes) so it stands out on any map; shown whatever the Animation setting says.
// The sprites are registered by animations/vehicleAnimator.ts.

import type * as maplibregl from 'maplibre-gl'
import type { LonLat } from '../data_providers/swisstopo/types'
import type { VehicleIcon } from '../animations/tripVehicles'
import { alive } from './common'
import { TRIP_COLOR } from './trip'

const SOURCE = 'preview-marker'
const DISC = 'preview-marker-disc'
const ICON = 'preview-marker-icon'

/** The hiker's sprite (the skier's on a ski trail), its step from `step` (0 or 1), facing the way it goes */
export const previewIcon = (step: 0 | 1, left: boolean, skis = false): VehicleIcon => `vehicle-${skis ? 'skier' : 'hiker'}-${left ? 'l' : 'r'}${step}`

/** Shows the marker at a point (null: gone) */
export function setPreviewMarker(map: maplibregl.Map, marker: { at: LonLat; icon: VehicleIcon } | null): void {
  const data: GeoJSON.FeatureCollection<GeoJSON.Point> = {
    type: 'FeatureCollection',
    features: marker ? [{ type: 'Feature', properties: { icon: marker.icon }, geometry: { type: 'Point', coordinates: marker.at } }] : [],
  }
  const source = map.getSource<maplibregl.GeoJSONSource>(SOURCE)
  if (source) return void source.setData(data)
  if (!marker) return
  map.addSource(SOURCE, { type: 'geojson', data })
  map.addLayer({
    id: DISC,
    type: 'circle',
    source: SOURCE,
    paint: { 'circle-radius': 15, 'circle-color': '#ffffff', 'circle-opacity': 0.9, 'circle-stroke-width': 3, 'circle-stroke-color': TRIP_COLOR, 'circle-pitch-alignment': 'viewport' },
  })
  map.addLayer({
    id: ICON,
    type: 'symbol',
    source: SOURCE,
    layout: {
      'icon-image': ['get', 'icon'],
      'icon-size': 1.6,
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
      'icon-rotation-alignment': 'viewport',
      'icon-pitch-alignment': 'viewport',
    },
  })
}

export function removePreviewMarker(map: maplibregl.Map): void {
  if (!alive(map)) return
  for (const id of [ICON, DISC]) if (map.getLayer(id)) map.removeLayer(id)
  if (map.getSource(SOURCE)) map.removeSource(SOURCE)
}
