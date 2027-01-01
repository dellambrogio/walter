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
/** The last ones picked, the newest first: a hike selected again on the same day has its own again */
export type Kept = { travels: Travel[]; lunches: PlanLunch[] }

const KEY = 'walter.mobile.travel'
const NONE: Kept = { travels: [], lunches: [] }
/** So many are kept: each has its trains' whole way in it */
const MANY = 12

export const travelScope = (planKey: string, day: string, stops: string, origin: string | null) => [planKey, day, stops, origin ?? ''].join('/')

const isTrip = (t: unknown): t is Trip => {
  const trip = t as Partial<Trip> | null
  return !!trip && typeof trip.depart === 'string' && typeof trip.arrive === 'string' && typeof trip.transfers === 'number' && Array.isArray(trip.legs)
}

const isTravel = (t: unknown): t is Travel => {
  const travel = t as Partial<Travel> | null
  return !!travel && typeof travel.for === 'string' && (travel.out === undefined || isTrip(travel.out)) && (travel.back === undefined || isTrip(travel.back))
}
const isLunch = (l: unknown): l is PlanLunch => {
  const lunch = l as Partial<PlanLunch> | null
  return !!lunch && typeof lunch.plan === 'string' && typeof lunch.usual === 'number' && typeof lunch.minutes === 'number'
}
const list = (several: unknown, one: unknown): unknown[] => (Array.isArray(several) ? several : [one])

/** What was kept; nothing that's broken. travel, lunch: from before there were several */
export function readTravel(raw: string | null): Kept {
  try {
    const k = (JSON.parse(raw ?? 'null') ?? {}) as Record<'travels' | 'travel' | 'lunches' | 'lunch', unknown>
    return { travels: list(k.travels, k.travel).filter(isTravel), lunches: list(k.lunches, k.lunch).filter(isLunch) }
  } catch {
    return NONE
  }
}

export const withTravel = (kept: Kept, travel: Travel): Kept => ({ ...kept, travels: [travel, ...kept.travels.filter((t) => t.for !== travel.for)].slice(0, MANY) })
export const withLunch = (kept: Kept, lunch: PlanLunch): Kept => ({ ...kept, lunches: [lunch, ...kept.lunches.filter((l) => l.plan !== lunch.plan)].slice(0, MANY) })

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
      if (kept.travels.length || kept.lunches.length) localStorage.setItem(KEY, JSON.stringify(kept))
      else localStorage.removeItem(KEY)
    } catch {
      // storage blocked: it lasts for the visit
    }
  }, [kept])
  const selectTravel = useCallback((travel: Travel) => setKept((k) => withTravel(k, travel)), [])
  const selectLunch = useCallback((lunch: PlanLunch) => setKept((k) => withLunch(k, lunch)), [])
  return { ...kept, selectTravel, selectLunch }
}
export type SelectedTravel = ReturnType<typeof useSelectedTravel>

const same = (a: Trip) => (b: Trip) => a.depart === b.depart && a.arrive === b.arrive

/** A way's connections with the picked one in its place, when the search didn't give it: an earlier or a later one */
export function withPicked(trips: Trip[], picked: Trip | undefined): Trip[] {
  if (!picked || trips.some(same(picked))) return trips
  const at = trips.findIndex((t) => t.depart > picked.depart)
  return at < 0 ? [...trips, picked] : [...trips.slice(0, at), picked, ...trips.slice(at)]
}
