// What the day's two looks share: the timeline (PlanCalendar) and the phone's cards (mobile/DayCards)

import type { HourWeather } from '../../data_providers/meteoswiss/api'
import { temp } from '../../data_providers/meteoswiss/weather'

/** When a hike without public transport can start */
export const STARTS = Array.from({ length: 21 }, (_, i) => 6 * 60 + i * 30) // 6:00 to 16:00

/** "0…5°": at the hike's highest and lowest point, as on the small card; one where they're the same */
export function temps({ low, top }: HourWeather): string {
  if (low === null || top === null) return ''
  return temp(low) === temp(top) ? `${temp(low)}°` : `${temp(top)}…${temp(low)}°`
}
