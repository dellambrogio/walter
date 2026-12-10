// The open route's planned day (the trip planner's picked connections, hike times and their lines), for Preview
// (ui/modes/preview): published by the route panel's TripPlanner, read by App, without threading it through
// every panel.

import { useSyncExternalStore } from 'react'
import type { TripTrack } from '../../data_providers/opentransportdata/api'
import type { DayPlan } from './calendar'

/** key: the planner's planKey ("stage:1.05", "trail:…", a hike's ends); plan null while the connections load */
export type OpenPlan = { key: string; plan: DayPlan | null; track: TripTrack | null }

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
