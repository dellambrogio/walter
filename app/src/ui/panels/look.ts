// What a viewpoint shows, in its panel and full screen: the panorama from there or its photos

import type { PlacePhotos } from './usePlacePhotos'

export type Look = 'panorama' | 'photos'

export const none = (photos: PlacePhotos) => photos === 'failed' || photos?.length === 0

/** What a viewpoint shows: the panorama, or the photos once picked; always the panorama where there are no photos */
export const lookOf = (picked: Look | null, photos: PlacePhotos): Look => (none(photos) ? 'panorama' : (picked ?? 'panorama'))
