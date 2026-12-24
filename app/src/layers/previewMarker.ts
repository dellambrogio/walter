// Preview's marker (spec R10): the hiker on foot, the vehicle on a ride, larger than the trip's miniature ones,
// on a light disc ringed in the trip's colour (magenta is the user's own hikes) so it stands out on any map; shown
// whatever the Animation setting says. The sprites are registered by animations/vehicleAnimator.ts.

import type * as maplibregl from 'maplibre-gl'
import { TERRAIN } from '../basemap/basemaps'
import type { LonLat } from '../data_providers/swisstopo/types'
import { NO_POLYGON_OFFSET, setDeckLayers } from './deckShared'
import { offsetRight, vehicleKind, vehicleWorldScale, type PreparedLeg, type VehicleIcon, type VehicleInstance, type VehicleKind, type VehicleMeshPart } from '../animations/tripVehicles'
import { buildVehicleMeshScene } from '../animations/vehicleMeshes'
import { alive } from './common'
import { TRIP_COLOR } from './trip'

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
  setDeckLayers(map, SLOT, null)
  for (const id of [ICON, DISC]) if (map.getLayer(id)) map.removeLayer(id)
  if (map.getSource(SOURCE)) map.removeSource(SOURCE)
}

// The 3D vehicle (desktop, the map tilted over the terrain): the Animation layer's model of the train, bus or lift
// riding the line, bigger than the trip's miniatures as the sprite is, tilted with the slope, a lift's cabin on its
// cable. Drawn in its own deck.gl slot, so it shows whatever the Animation setting says.
const SLOT = 'preview'
const PARTS: Partial<Record<VehicleKind, VehicleMeshPart>> = {
  train: 'train-head',
  tram: 'tram-head',
  bus: 'bus',
  cable_car: 'cable-car',
  gondola: 'gondola',
  chairlift: 'chairlift',
  funicular: 'funicular',
  boat: 'boat',
}
const CARS: Partial<Record<VehicleKind, { part: VehicleMeshPart; length: number }>> = { train: { part: 'train-car', length: 24 }, tram: { part: 'tram-car', length: 15 } }
const AERIAL: VehicleKind[] = ['cable_car', 'gondola', 'chairlift']
const BIGGER = 2.5 // than the trip's miniatures, as the sprite is (icon-size 1.6 on a disc)

/** True when a segment's mode has a 3D model (a train, bus, lift…, not the hiker) */
export const has3dVehicle = (mode: string | null): boolean => {
  const kind = mode === 'hike' || mode === 'walk' || mode === null ? null : vehicleKind(mode)
  return !!kind && !!PARTS[kind]
}

/** Shows the 3D vehicle at a point, heading `bearing` (degrees), its mode's model (null: gone) */
export function setPreviewVehicle(map: maplibregl.Map, vehicle: { at: LonLat; bearing: number; mode: string } | null): void {
  const kind = vehicle ? vehicleKind(vehicle.mode) : null
  const part = kind ? PARTS[kind] : undefined
  if (!vehicle || !kind || !part || !alive(map)) return void (alive(map) && setDeckLayers(map, SLOT, null))
  const [lon, lat] = vehicle.at
  const scale = vehicleWorldScale(kind, map.getZoom(), lat) * BIGGER
  const cosLat = Math.cos((lat * Math.PI) / 180)
  const instance = (at: LonLat, p: VehicleMeshPart): VehicleInstance => ({
    kind, part: p, icon: 'vehicle-bus', lon: at[0], lat: at[1], bearing: vehicle.bearing, opacity: 1, size: 1, worldScale: scale,
    stride: 0, upright: true, anchor: 'center', leg: null as unknown as PreparedLeg, distM: 0, // no leg: the height is sampled here
  })
  const instances = [instance(vehicle.at, part)]
  const car = CARS[kind]
  if (car) instances.push(instance(ahead(vehicle.at, cosLat, vehicle.bearing, -car.length * scale), car.part)) // one car behind the head
  const terrain = !!map.getTerrain()
  const ground = (p: LonLat) => (terrain ? (map.queryTerrainElevation(p) ?? 0) : 0)
  const scene = buildVehicleMeshScene(instances, [lon, lat], (inst) => {
    const at: LonLat = [inst.lon, inst.lat]
    if (AERIAL.includes(kind)) return { z: ground(at) + (terrain ? 14 * TERRAIN.exaggeration : 9 * scale), slope: 0 }
    const half = 8 * scale
    const back = ground(ahead(at, cosLat, vehicle.bearing, -half))
    const fwd = ground(ahead(at, cosLat, vehicle.bearing, half))
    const slope = terrain ? Math.max(-0.65, Math.min(0.65, Math.atan2(fwd - back, 2 * half))) : 0
    return { z: ground(at) + 0.45 * Math.min(scale, 4), slope }
  })
  setDeckLayers(map, SLOT, ({ VehicleMeshLayer, COORDINATE_SYSTEM }) => [
    new VehicleMeshLayer({
      id: 'preview-vehicle-3d',
      scene,
      coordinateSystem: COORDINATE_SYSTEM.LNGLAT_OFFSETS,
      coordinateOrigin: [lon, lat, 0],
      getPolygonOffset: NO_POLYGON_OFFSET,
      parameters: { depthWriteEnabled: true, cullMode: 'none' },
    }),
  ])
}

/** The point `metres` ahead along a bearing (behind when negative) */
function ahead([lon, lat]: LonLat, cosLat: number, bearing: number, metres: number): LonLat {
  return offsetRight(lon, lat, cosLat, bearing - 90, metres)
}
