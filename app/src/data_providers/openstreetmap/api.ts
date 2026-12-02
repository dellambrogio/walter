// OpenStreetMap: the SAC huts, prepared at build time into the static bundle (see README.md)

import { getJson } from '../bundle'
import type { HutCollection } from './types'

export type * from './types'

/** Every SAC hut and bivouac in Switzerland */
export const fetchSacHuts = (signal?: AbortSignal): Promise<HutCollection> => getJson<HutCollection>('sac_huts.geojson', signal)
