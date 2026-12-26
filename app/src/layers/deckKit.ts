// Everything of deck.gl the map's 3D layers need (the lift cables, the sea of fog, the 3D vehicles), in a chunk of its
// own: ~500 kB that only loads the first time one of them is shown (deckShared.setDeckLayers), not with the app.
// Import it only through setDeckLayers; elsewhere import deck.gl's types alone (import type).

export const COORDINATE_SYSTEM = {
  LNGLAT_OFFSETS: 'lnglat-offsets',
} as const
export { PathLayer } from '@deck.gl/layers'
export { MapLibreOverlay } from '@deck.gl/maplibre'
export { FogSurfaceLayer } from './fogSurfaceLayer'
export { VehicleMeshLayer } from '../animations/vehicleMeshLayer'
