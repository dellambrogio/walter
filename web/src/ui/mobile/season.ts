// The season changed since the activity was chosen: the phone offers to switch, once a season

import { seasonActivity, type Activity } from '../activities/activities'

const KEY = 'walter.mobile.season'
const HIKING = ['hiking', 'winter-hiking']

/** This season's hiking, when the other season's is on and it wasn't turned down yet */
export function seasonOffer(activity: Pick<Activity, 'id'>, date: Date, turnedDown: string | null): Activity | null {
  const now = seasonActivity(date)
  return HIKING.includes(activity.id) && now.id !== activity.id && turnedDown !== now.id ? now : null
}

export function loadTurnedDown(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

const listeners = new Set<() => void>()
export function onTurnedDown(listener: () => void): () => void {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** An activity was picked by hand: nothing to offer until the next season */
export const chosen = (): void => saveTurnedDown(seasonActivity().id)

export function saveTurnedDown(id: string): void {
  try {
    localStorage.setItem(KEY, id)
  } catch {
    // storage blocked: offered again
  }
  listeners.forEach((l) => l())
}
