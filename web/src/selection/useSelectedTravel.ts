// The selected travel: the connections there and back (or none, and when to start) and the lunch break, kept in this browser as the hike and the day.
// Without a pick the planner (ui/trip/TripPlanner.tsx) takes the first ones. Going without public transport always, the usual lunch break and the
// stops picked at a hike's ends are settings of their own (storage/)

import { useCallback, useEffect, useState } from 'react'
import type { Trip } from '../data_providers/sbb/api'

/** for: the hike, day, stops and start station it's picked for (travelScope): for another one there's none.
 *  none: without public transport; start: when to start then, or from home, minutes since midnight; backAfter: "HH:MM", when the way back can leave */
export type Travel = { for: string; none?: boolean; start?: number; out?: Trip; back?: Trip; backAfter?: string }
/** plan: the hike it's for, whatever the day; usual: the settings' break when it was picked, as another one there counts again */
export type PlanLunch = { plan: string; usual: number; minutes: number }
type Kept = { travel: Travel | null; lunch: PlanLunch | null }

const KEY = 'walter.mobile.travel'
const NONE: Kept = { travel: null, lunch: null }

export const travelScope = (planKey: string, day: string, stops: string, origin: string | null) => [planKey, day, stops, origin ?? ''].join('/')

const isTrip = (t: unknown): t is Trip => {
  const trip = t as Partial<Trip> | null
  return !!trip && typeof trip.depart === 'string' && typeof trip.arrive === 'string' && typeof trip.transfers === 'number' && Array.isArray(trip.legs)
}

/** What was kept; nothing that's broken */
export function readTravel(raw: string | null): Kept {
  try {
    const { travel: t, lunch: l } = (JSON.parse(raw ?? 'null') ?? {}) as Partial<Kept>
    const travel = t && typeof t.for === 'string' && (t.out === undefined || isTrip(t.out)) && (t.back === undefined || isTrip(t.back)) ? t : null
    return { travel, lunch: l && typeof l.plan === 'string' && typeof l.usual === 'number' && typeof l.minutes === 'number' ? l : null }
  } catch {
    return NONE
  }
}

function load(): Kept {
  try {
    return readTravel(localStorage.getItem(KEY))
  } catch {
    return NONE
  }
}

export function useSelectedTravel() {
  const [kept, setKept] = useState(load)
  useEffect(() => {
    try {
      if (kept.travel || kept.lunch) localStorage.setItem(KEY, JSON.stringify(kept))
      else localStorage.removeItem(KEY)
    } catch {
      // storage blocked: it lasts for the visit
    }
  }, [kept])
  const selectTravel = useCallback((travel: Travel) => setKept((k) => ({ ...k, travel })), [])
  const selectLunch = useCallback((lunch: PlanLunch) => setKept((k) => ({ ...k, lunch })), [])
  const clear = useCallback(() => setKept(NONE), [])
  return { ...kept, selectTravel, selectLunch, clear }
}
export type SelectedTravel = ReturnType<typeof useSelectedTravel>

const same = (a: Trip) => (b: Trip) => a.depart === b.depart && a.arrive === b.arrive

/** A way's connections with the picked one in its place, when the search didn't give it: an earlier or a later one */
export function withPicked(trips: Trip[], picked: Trip | undefined): Trip[] {
  if (!picked || trips.some(same(picked))) return trips
  const at = trips.findIndex((t) => t.depart > picked.depart)
  return at < 0 ? [...trips, picked] : [...trips.slice(0, at), picked, ...trips.slice(at)]
}
