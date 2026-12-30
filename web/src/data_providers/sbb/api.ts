// Live public transport connections for a hike, from and back to the visitor's start station

import { loadOrigin } from '../../storage/store'
import { fetchStage } from '../swissmobility/api'
import { fetchLifts, routeTrails, type LonLat } from '../swisstopo/api'
import { dayConnections, findStations, laterTrips, nearestStop, stationsNear, stopsAt, swissTime, ticketLink, TimetableError, tripsArrivingBy } from './transport'
import { walkBy } from './walk'
import type { StopOptions } from './transport'
import type { Connections, Lift, StageStops, Station } from './types'

export type * from './types'
export { findStations, laterTrips, nearestStop, stationsNear, swissTime, ticketLink, TimetableError, tripsArrivingBy }

const walk = walkBy(routeTrails)
/** The stops picked at a hike's ends (storage/stopPicks.ts), by id */
export type Picks = NonNullable<StopOptions['picks']>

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

/** The stops at a stage's start and end (no start station needed): those picked, else the quickest to walk to, or the one a
 *  lift brings there; `swapped`: the stage walked from its end to its start */
export async function fetchStageStops(id: string, swapped: boolean, picks: Picks, signal?: AbortSignal): Promise<StageStops> {
  const [stage, list] = await Promise.all([fetchStage(id, signal), lifts()])
  const [from, to] = swapped ? [stage.end, stage.start] : [stage.start, stage.end]
  const [start, end] = await stopsAt(from, to, { lifts: list, walk, picks }, signal)
  return { start, end }
}

/** The stops at the ends of one of My Hikes (no start station needed) */
export async function fetchDrawnStops(start: LonLat, end: LonLat, picks: Picks, signal?: AbortSignal): Promise<Pick<Connections, 'start_stop' | 'end_stop'>> {
  const [start_stop, end_stop] = await stopsAt(start, end, { lifts: await lifts(), walk, picks, drawn: true }, signal)
  return { start_stop, end_stop }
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
  { picks, drawn }: { picks?: Picks; drawn?: boolean } = {},
) => lifts().then((list) => dayConnections(station(), start, end, timeH, date, backAfter, pauseMin, signal, { lifts: list, walk, picks, drawn }))
