// Openly licensed photos along a stage, from Wikimedia Commons

import { fetchStage } from '../swissmobility/api'
import { stagePhotos } from './photos'

export type * from './types'

/** Up to 24 photos along the stage, start to end */
export const fetchPhotos = async (id: string, signal?: AbortSignal) => stagePhotos(await fetchStage(id, signal), signal)
