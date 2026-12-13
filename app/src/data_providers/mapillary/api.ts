// Street-level photos along a stage, from Mapillary

import { fetchStage } from '../swissmobility/api'
import { stageStreetPhotos } from './photos'

export type * from './types'

/** Up to 12 photos taken on the stage's trail, looking the way it goes, start to end ([] without a token) */
export const fetchStreetPhotos = async (id: string, signal?: AbortSignal) => stageStreetPhotos(await fetchStage(id, signal), signal)

/** Mapillary's photos are under this licence */
export const LICENCE = { name: 'CC BY-SA 4.0', url: 'https://creativecommons.org/licenses/by-sa/4.0/' }
