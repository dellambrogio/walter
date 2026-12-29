// The open route's planned day (the trip planner's picked connections and hike times), for the Flyover
// (ui/modes/): published by the route panel's TripPlanner, read by App, without threading it through
// every panel.

import { useSyncExternalStore } from 'react'
import type { Trip } from '../../data_providers/sbb/api'
import type { DayPlan } from './calendar'

/** key: the planner's planKey ("stage:1.05", "trail:…", a hike's ends); plan null while the connections load
 *  (`loading`), or when there are none;
 *  pickOut: takes another connection there, one the planner doesn't list too */
export type OpenPlan = { key: string; plan: DayPlan | null; loading: boolean; pickOut: (trip: Trip) => void }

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

/** The route's plan, waiting up to `ms` while the timetable is still asked; null when it has none */
export function planSoon(key: string, ms: number): Promise<DayPlan | null> {
  const plan = () => (current?.key === key ? current.plan : null)
  const loading = () => current?.key === key && current.loading
  if (!loading()) return Promise.resolve(plan())
  return new Promise((resolve) => {
    const done = () => {
      window.clearTimeout(timer)
      stop()
      resolve(plan())
    }
    const timer = window.setTimeout(done, ms)
    const stop = subscribe(() => void (loading() || done()))
  })
}

export const useOpenPlan = (): OpenPlan | null => useSyncExternalStore(subscribe, () => current)
