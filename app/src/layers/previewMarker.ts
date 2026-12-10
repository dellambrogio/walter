// Preview's marker (spec R10): the hiker on foot, the vehicle on a ride, larger than the trip's miniature ones,
// on a light disc so it stands out on any map; shown whatever the Animation setting says. The sprites are the
// trip layer's (added with it, layers/trip.ts).

import type * as maplibregl from 'maplibre-gl'
import type { LonLat } from '../data_providers/swisstopo/types'
import { vehicleKind, type VehicleIcon } from './tripVehicles'

const SOURCE = 'preview-marker'
const DISC = 'preview-marker-disc'
const ICON = 'preview-marker-icon'

const ICONS: Partial<Record<NonNullable<ReturnType<typeof vehicleKind>>, VehicleIcon>> = {
  train: 'vehicle-train-head',
  tram: 'vehicle-tram-head',
  bus: 'vehicle-bus',
  cable_car: 'vehicle-cable-car',
  gondola: 'vehicle-gondola',
  chairlift: 'vehicle-chairlift',
  funicular: 'vehicle-funicular',
  boat: 'vehicle-boat',
}

/** The sprite for a segment's mode; on foot the hiker (the skier on a ski trail), its step from `step` (0 or 1),
 *  facing the way it goes */
export function previewIcon(mode: string | null, step: 0 | 1, left: boolean, skis = false): VehicleIcon {
  const kind = mode === 'hike' || mode === 'walk' || mode === null ? null : vehicleKind(mode)
  if (kind && ICONS[kind]) return ICONS[kind]
  const who = skis && mode === 'hike' ? 'skier' : 'hiker'
  return `vehicle-${who}-${left ? 'l' : 'r'}${step}`
}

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
    paint: { 'circle-radius': 15, 'circle-color': '#ffffff', 'circle-opacity': 0.9, 'circle-stroke-width': 3, 'circle-stroke-color': '#a8329b', 'circle-pitch-alignment': 'viewport' },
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
  if (!map.getStyle()) return
  for (const id of [ICON, DISC]) if (map.getLayer(id)) map.removeLayer(id)
  if (map.getSource(SOURCE)) map.removeSource(SOURCE)
}
