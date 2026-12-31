// Openly licensed photos along a stage or of a place, from Wikimedia Commons

import { placePhotos } from './photos'

export type * from './types'

/** Up to 12 photos of a place: its own Commons file first (if it names one), then those taken nearby */
export const fetchPlacePhotos = (at: [lon: number, lat: number], file?: string, signal?: AbortSignal) => placePhotos(at, file, signal)
