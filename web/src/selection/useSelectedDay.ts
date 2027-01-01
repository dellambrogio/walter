// The selected day, YYYY-MM-DD, '' until one is picked: the day out's, everywhere the app goes by one (Plan, the forecast's layers, the filters, links).
// Never picked by Walter itself

import { useState } from 'react'
import { todayIso } from '../ui/shared/dates'

/** What a link can open, with its day: a day alone isn't someone's plan */
const PLANNED = ['stage', 'ride', 'trail', 'hike']

/** At the start: that of a link to a hike on its day, if it hasn't gone by; else the one kept with the hike; else none */
export function firstDay(link: URLSearchParams, kept = '', now = new Date()): string {
  const day = link.get('wxd') ?? ''
  return day >= todayIso(now) && PLANNED.some((p) => link.has(p)) ? day : kept
}

export function useSelectedDay(link: URLSearchParams, kept?: string) {
  const [day, selectDay] = useState(() => firstDay(link, kept))
  return { day, selectDay }
}
