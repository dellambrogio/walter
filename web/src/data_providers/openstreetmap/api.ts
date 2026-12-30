// OpenStreetMap: the SAC huts, the places along the way, the peaks and the ski trails and sledge runs, prepared at build time into the static bundle
// (see README.md)

import { getJson } from '../bundle'
import type { HutCollection, Peak, PlaceCollection, PlaceKind, Ride, SportCollection, SportKind, TrailDetail, TrailRow } from './types'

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

/** One of SchweizMobil's cycling, mountain bike or skating routes, by sport and number ("cycling.1"), for its panel */
export const fetchRide = (id: string, signal?: AbortSignal): Promise<Ride> => getJson<Ride>(`rides/${encodeURIComponent(id)}.json`, signal)

/** The ski trails and sledge runs as whole trails, one row each (~580, for the list, the filters and the map) */
export const fetchTrailRows = (signal?: AbortSignal): Promise<TrailRow[]> => getJson<TrailRow[]>('winter_trails.json', signal)

/** One trail in full, for its panel */
export const fetchTrail = (id: string, signal?: AbortSignal): Promise<TrailDetail> =>
  getJson<TrailDetail>(`winter_trails/${encodeURIComponent(id)}.json`, signal)
