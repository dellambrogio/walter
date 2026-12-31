// About how long the way from the start station to a hike takes: the timetable can't be asked for a thousand hikes

import { formatHours } from '../shared/format'

/** Door to trail: this many minutes, and the straight line at this speed */
const CHANGES_MIN = 30
const TRAVEL_KMH = 50
/** Told no finer than this, minutes: it's reckoned, not looked up */
const STEP_MIN = 15

/** Minutes from the start station, by the straight line, km */
export const travelMin = (km: number): number => CHANGES_MIN + (km / TRAVEL_KMH) * 60

/** "1 h 30", "45 min": the way there from the start station */
export function travelText(km: number): string {
  const min = Math.round(travelMin(km) / STEP_MIN) * STEP_MIN
  return `${min < 60 ? `${min} min` : formatHours(min / 60)}`
}
