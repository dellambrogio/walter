// Car sharing: the Mobility stations, from sharedmobility.ch (see stations.ts)

import { loadStations } from './stations'
import type { CarSharingCollection } from './types'

export type * from './types'

/** Every Mobility car sharing station in Switzerland */
export const fetchCarSharing = (signal?: AbortSignal): Promise<CarSharingCollection> => loadStations(signal)
