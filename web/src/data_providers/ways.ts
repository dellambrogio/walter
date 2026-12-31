// What each stage's way goes through (data/weather/ways.py, made by the deploy): the closures on it and a rough line with its
// heights, for the list's sort Best for this day. A hike's panel asks for itself, with the whole line.

import { getOptionalJson } from './bundle'
import type { RideFacts, RideLevel, RideWay } from './openstreetmap/types'

/** title: the place's, its parts as one; duration: as the canton wrote it; detours: those of the official ways around it */
export type WayClosure = { kind: 'closure' | 'detour'; title: string; duration: string | null; detours?: (string | null)[] }
/** way: [east, north, lowest, highest, …] about every 500 m, LV95 metres; east and north from the point before */
export type StageWay = { way: number[]; closed?: WayClosure[] }
export type WaysFile = { retrieved: string; stages: Record<string, StageWay> }
/** A day's ride: a cycling, mountain bike or skating route of one stage, or a stage of another; its way about every 1 km */
export type RideWayRow = StageWay & RideFacts & {
  name: string
  fitness?: RideLevel // its route's, for a stage without its own
  technique?: RideLevel
  surface?: Partial<Record<RideWay, number>> // km of each
  busy?: number // km on roads with over 5000 vehicles a day; not there: not known
}
/** By the app's ids: "cycling.104", "cycling.1.2" */
export type RidesFile = { retrieved: string; rides: Record<string, RideWayRow> }

/** null: none in the bundle */
export const fetchWays = () => getOptionalJson<WaysFile>('ways/index.json')
/** The same for the rides, for Plan's suggested rides (ui/suggest); null: none in the bundle */
export const fetchRideWays = () => getOptionalJson<RidesFile>('ways/rides.json')

const CLOSURES_HOURS = 48 // the deploy asks again every few hours: a copy this old is from one that failed

/** Whether its closures can still be told: one opened since must not count for long */
export const closuresHold = (file: WaysFile, now: number) => now - Date.parse(file.retrieved) < CLOSURES_HOURS * 3600_000

/** The rough line's points, LV95, with the lowest and highest height around each */
export function wayPoints({ way }: StageWay): { at: [number, number]; low: number; top: number }[] {
  const points = []
  let [x, y] = [0, 0]
  for (let i = 0; i + 3 < way.length; i += 4) {
    x += way[i]
    y += way[i + 1]
    points.push({ at: [x, y] as [number, number], low: way[i + 2], top: way[i + 3] })
  }
  return points
}
