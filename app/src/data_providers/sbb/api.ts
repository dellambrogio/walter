// Live public transport connections for a hike, from and back to the visitor's start station

import { loadOrigin } from '../../storage/store'
import { fetchStage } from '../swissmobility/api'
import type { LonLat } from '../swisstopo/types'
import { dayConnections, findStations, nearestStop } from './transport'
import type { Connections, Station } from './types'

export type * from './types'
export { findStations, nearestStop }

function station(): Station {
  const origin = loadOrigin()
  if (!origin) throw new Error('Choose a start station first')
  return origin
}

/** Connections for one stage on a date */
export async function fetchConnections(id: string, date: string, pauseMin: number, backAfter: string | null, signal?: AbortSignal): Promise<Connections> {
  const stage = await fetchStage(id, signal)
  return dayConnections(station(), stage.start, stage.end, stage.time_h, date, backAfter, pauseMin, signal)
}

/** The same for any hike from `start` to `end` taking `timeH`, e.g. one of My Hikes while it's drawn */
export const fetchLineConnections = (
  start: LonLat,
  end: LonLat,
  timeH: number,
  date: string,
  pauseMin: number,
  backAfter: string | null,
  signal?: AbortSignal,
) => dayConnections(station(), start, end, timeH, date, backAfter, pauseMin, signal)
