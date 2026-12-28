// The open route's planned day (the trip planner's picked connections and hike times), for the Flyover
// (ui/modes/): published by the route panel's TripPlanner, read by App, without threading it through
// every panel.

import { useSyncExternalStore } from 'react'
import type { Trip } from '../../data_providers/sbb/api'
import type { DayPlan } from './calendar'

/** key: the planner's planKey ("stage:1.05", "trail:…", a hike's ends); plan null while the connections load;
 *  pickOut: takes another connection there, one the planner doesn't list too */
export type OpenPlan = { key: string; plan: DayPlan | null; pickOut: (trip: Trip) => void }

let current: OpenPlan | null = null
const listeners = new Set<() => void>()

export function publishPlan(next: OpenPlan | null): void {
  current = next
  listeners.forEach((l) => l())
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useOpenPlan = (): OpenPlan | null => useSyncExternalStore(subscribe, () => current)
