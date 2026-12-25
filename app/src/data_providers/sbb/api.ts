// Live public transport connections for a hike, from and back to the visitor's start station

import { loadOrigin } from '../../storage/store'
import { fetchStage } from '../swissmobility/api'
import { fetchLifts, type LonLat } from '../swisstopo/api'
import { dayConnections, drawnStop, findStations, laterTrips, nearestStop, stopFor, ticketLink, TimetableError } from './transport'
import type { Connections, Lift, StageStops, Station } from './types'

export type * from './types'
export { findStations, laterTrips, nearestStop, ticketLink, TimetableError }

function station(): Station {
  const origin = loadOrigin()
  if (!origin) throw new Error('Choose a start station first')
  return origin
}

/** The lifts with a name, station to station: for trail ends only a lift reaches (none if they can't be loaded) */
let liftList: Promise<Lift[]> | null = null
function lifts(): Promise<Lift[]> {
  liftList ??= fetchLifts()
    .then((c) =>
      c.features
        .filter((f) => f.properties.name && f.geometry.coordinates.length >= 2)
        .map((f) => {
          const p = f.properties
          const line = f.geometry.coordinates.map((c): LonLat => [c[0], c[1]])
          return { name: p.name!, website: p.website ?? null, kind: p.kind, length_m: p.length_m, line }
        }),
    )
    .catch(() => {
      liftList = null // try again next time
      return []
    })
  return liftList
}

/** Connections for one stage on a date */
export async function fetchConnections(id: string, date: string, pauseMin: number, backAfter: string | null, signal?: AbortSignal): Promise<Connections> {
  const [stage, list] = await Promise.all([fetchStage(id, signal), lifts()])
  return dayConnections(station(), stage.start, stage.end, stage.time_h, date, backAfter, pauseMin, signal, list)
}

/** The stops at a stage's start and end (no start station needed): the nearest, or the one a lift brings there */
export async function fetchStageStops(id: string, signal?: AbortSignal): Promise<StageStops> {
  const [stage, list] = await Promise.all([fetchStage(id, signal), lifts()])
  const [start, end] = await Promise.all([stopFor(stage.start, list, signal), stopFor(stage.end, list, signal)])
  return { start, end }
}

/** The stops at the ends of one of My Hikes (no start station needed) */
export async function fetchDrawnStops(start: LonLat, end: LonLat, signal?: AbortSignal): Promise<Pick<Connections, 'start_stop' | 'end_stop'>> {
  const list = await lifts()
  const [a, b] = await Promise.all([stopFor(start, list, signal), stopFor(end, list, signal)])
  return { start_stop: drawnStop(a), end_stop: drawnStop(b) }
}

/** Connections for any hike from `start` to `end` taking `timeH`; `drawn`: one of My Hikes, saved or not */
export const fetchLineConnections = (
  start: LonLat,
  end: LonLat,
  timeH: number,
  date: string,
  pauseMin: number,
  backAfter: string | null,
  signal?: AbortSignal,
  drawn = false,
) => lifts().then((list) => dayConnections(station(), start, end, timeH, date, backAfter, pauseMin, signal, list, drawn))
