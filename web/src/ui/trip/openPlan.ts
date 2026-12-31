// The open route's planned day (the trip planner's picked connections and hike times), for the Flyover
// (ui/modes/), the warnings and Plan: published by its TripPlanner, read by its key, without threading it
// through every panel.

import { useSyncExternalStore } from 'react'
import type { Trip } from '../../data_providers/sbb/api'
import type { DayPlan } from './calendar'

/** key: the planner's planKey ("stage:1.05", "trail:…", a hike's ends); plan null while the connections load
 *  (`loading`), or when there are none;
 *  pickOut: takes another connection there, one the planner doesn't list too */
export type OpenPlan = { key: string; plan: DayPlan | null; loading: boolean; pickOut: (trip: Trip) => void }

const open = new Map<string, OpenPlan>() // the Plan's, and that of the hike being drawn
const listeners = new Set<() => void>()

export function publishPlan(next: OpenPlan): void {
  open.set(next.key, next)
  listeners.forEach((l) => l())
}

/** Its planner is gone */
export function dropPlan(key: string): void {
  if (open.delete(key)) listeners.forEach((l) => l())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useOpenPlan = (key: string | null | undefined): OpenPlan | null => useSyncExternalStore(subscribe, () => (key ? open.get(key) : null) ?? null)
