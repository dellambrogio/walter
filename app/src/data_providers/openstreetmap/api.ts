// OpenStreetMap: the SAC huts, the places along the way and the peaks, prepared at build time into the static bundle
// (see README.md)

import { getJson } from '../bundle'
import type { HutCollection, Peak, PlaceCollection, PlaceKind } from './types'

export type * from './types'

/** Every SAC hut and bivouac in Switzerland */
export const fetchSacHuts = (signal?: AbortSignal): Promise<HutCollection> => getJson<HutCollection>('sac_huts.geojson', signal)

/** One kind of place: mountain huts, drinking water, viewpoints, picnic sites or shelters */
export const fetchPlaces = (kind: PlaceKind, signal?: AbortSignal): Promise<PlaceCollection> =>
  getJson<PlaceCollection>(`places/${kind}.geojson`, signal)

/** Every named peak with a height in Switzerland and a band around it, highest first (~24,000, ~400 kB compressed) */
export const fetchPeaks = (signal?: AbortSignal): Promise<Peak[]> => getJson<Peak[]>('peaks.json', signal)
