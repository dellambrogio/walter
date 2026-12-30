// The cycling, mountain bike and skating routes and stages starred or marked as ridden: in the same lists as the hikes'
// (storage/favourites.ts, done.ts), by their ids ("cycling.6", its stage 2 "cycling.6.2"), and the favourites' lines for the map

import { useEffect, useMemo, useState } from 'react'
import { fetchRide, type RideKind, type SportCollection, type SportKind } from '../../data_providers/openstreetmap/api'
import { rideLine, type FavouriteRide, type RideLine } from '../../layers/sports'
import { rideOf } from './rideText'

/** The marks apart: the hikes' ids, and the rides' */
export function splitMarks(ids: ReadonlySet<string>): { hikes: ReadonlySet<string>; rides: ReadonlySet<string> } {
  const all = [...ids]
  return { hikes: new Set(all.filter((id) => !rideOf(id))), rides: new Set(all.filter((id) => rideOf(id))) }
}

/** The mark's word: skates aren't ridden */
export const doneWord = (kind: RideKind) => (kind === 'skating' ? 'Skated' : 'Ridden')

/** The starred ones' lines, of the sports whose lines are in (their layer is on, or was): a route's from them, a stage's from its route's file */
export function useFavouriteRides(favourites: ReadonlySet<string>, sports: Partial<Record<SportKind, SportCollection>>): FavouriteRide[] {
  const [stages, setStages] = useState<Record<string, RideLine>>({})
  const asked = [...favourites].filter((id) => rideOf(id)?.stage != null && sports[rideOf(id)!.kind]).join(',')
  useEffect(() => {
    if (!asked) return
    const controller = new AbortController()
    for (const id of asked.split(',')) {
      const { route, stage } = rideOf(id)!
      fetchRide(route, controller.signal) // kept: once per route
        .then((ride) => {
          const line = ride.stages?.find((s) => s.nr === stage)?.line
          if (line) setStages((s) => (s[id] ? s : { ...s, [id]: { type: 'MultiLineString', coordinates: [line] } }))
        })
        .catch(() => {}) // without its outline: it's still starred
    }
    return () => controller.abort()
  }, [asked])
  return useMemo(
    () =>
      [...favourites].flatMap((id) => {
        const ride = rideOf(id)
        const line = ride && (ride.stage === null ? rideLine(id, sports) : stages[id])
        return line ? [{ kind: ride.kind, line }] : []
      }),
    [favourites, sports, stages],
  )
}
