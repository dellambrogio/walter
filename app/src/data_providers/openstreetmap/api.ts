// OpenStreetMap: the SAC huts, the places along the way, the peaks and the ski trails and sledge runs, prepared at build time into the static bundle
// (see README.md)

import { getJson } from '../bundle'
import type { HutCollection, Peak, PlaceCollection, PlaceKind, SportCollection, SportKind } from './types'

export type * from './types'

/** Every SAC hut and bivouac in Switzerland */
export const fetchSacHuts = (signal?: AbortSignal): Promise<HutCollection> => getJson<HutCollection>('sac_huts.geojson', signal)

/** One kind of place: mountain huts, drinking water, viewpoints, picnic sites, shelters, hotels, guest houses,
 *  campsites, bike rental, swimming or sights */
export const fetchPlaces = (kind: PlaceKind, signal?: AbortSignal): Promise<PlaceCollection> =>
  getJson<PlaceCollection>(`places/${kind}.geojson`, signal)

/** Every named peak with a height in Switzerland and a band around it, highest first (~24,000, ~400 kB compressed) */
export const fetchPeaks = (signal?: AbortSignal): Promise<Peak[]> => getJson<Peak[]>('peaks.json', signal)

/** One sport's ways: the cross-country ski trails (~4,800 pieces, ~2.5 MB) or the sledge runs (~600) */
export const fetchSports = (kind: SportKind, signal?: AbortSignal): Promise<SportCollection> =>
  getJson<SportCollection>(`sports/${kind}.geojson`, signal)
