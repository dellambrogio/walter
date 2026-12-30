// The walk between a stop and the trail: along the trails and streets, its climb counted (the swisstopo router)

import type { LonLat, TrailRoute } from '../swisstopo/types'

export const WALK_M_PER_MIN = 4000 / 60 // on the flat
const MAX_GAP_M = 200 // a path further than this from the stop or the trail end isn't the walk between them

const WAIT_MS = 8000 // for the paths: a download that stalls doesn't hold up the stops and the timetable

/** Minutes on foot from one point to the other, that way round (up isn't down); null when no path is known */
export type Walk = (from: LonLat, to: LonLat, signal?: AbortSignal) => Promise<number | null>

export const metres = ([lon1, lat1]: LonLat, [lon2, lat2]: LonLat) =>
  Math.hypot((lon2 - lon1) * 111_320 * Math.cos((((lat1 + lat2) / 2) * Math.PI) / 180), (lat2 - lat1) * 110_574)

/** The walk by `route` (routeTrails), which moves both points onto the nearest path: the way to it is added, flat */
export const walkBy = (route: (waypoints: LonLat[], signal?: AbortSignal) => Promise<TrailRoute>): Walk =>
  async (from, to, signal) => {
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      const late = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('The paths take too long')), WAIT_MS)
      })
      const { waypoints, time_h } = await Promise.race([route([from, to], signal), late])
      const gaps = [metres(from, waypoints[0]), metres(to, waypoints[waypoints.length - 1])]
      if (Math.max(...gaps) > MAX_GAP_M) return null
      return Math.ceil(time_h * 60 + (gaps[0] + gaps[1]) / WALK_M_PER_MIN)
    } catch (e) {
      if ((e as Error).name === 'AbortError') throw e
      return null // no path, or the paths can't be loaded (in time)
    } finally {
      clearTimeout(timer)
    }
  }
