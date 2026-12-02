// OpenStreetMap: the SAC huts and the places along the way, prepared at build time into the static bundle
// (see README.md)

import { getJson } from '../bundle'
import type { HutCollection, PlaceCollection, PlaceKind } from './types'

export type * from './types'

/** Every SAC hut and bivouac in Switzerland */
export const fetchSacHuts = (signal?: AbortSignal): Promise<HutCollection> => getJson<HutCollection>('sac_huts.geojson', signal)

/** One kind of place: mountain huts, drinking water, viewpoints, picnic sites or shelters */
export const fetchPlaces = (kind: PlaceKind, signal?: AbortSignal): Promise<PlaceCollection> =>
  getJson<PlaceCollection>(`places/${kind}.geojson`, signal)
