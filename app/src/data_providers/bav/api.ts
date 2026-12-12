// The public transport stops (FOT), prepared at build time into the static bundle (data/export/bav_stops.py)

import { getOptionalJson } from '../bundle'
import type { StopRow } from './types'

export type * from './types'

/** Every stop, or null when the bundle doesn't have them (one older than the file): the map then shows FOT's tiles */
export const fetchStops = (): Promise<StopRow[] | null> => getOptionalJson<StopRow[]>('stops.json')
