// The selected day, YYYY-MM-DD, '' until one is picked: the day out's, everywhere the app goes by one (Plan, the forecast's layers, the filters, links).
// Never picked by Walter itself; kept in this browser, with or without a hike

import { useEffect, useState } from 'react'
import { todayIso } from '../ui/shared/dates'

/** What a link can open, with its day: a day alone isn't someone's plan */
const PLANNED = ['stage', 'ride', 'trail', 'hike']

/** At the start: that of a link to a hike on its day, if it hasn't gone by; else the one kept; else none */
export function firstDay(link: URLSearchParams, kept = '', now = new Date()): string {
  const day = link.get('wxd') ?? ''
  return day >= todayIso(now) && PLANNED.some((p) => link.has(p)) ? day : kept
}

const KEY = 'walter.mobile.day'

/** What was kept, if it's a day that hasn't gone by */
export const readDay = (raw: string | null, today: string): string => (raw && /^\d{4}-\d\d-\d\d$/.test(raw) && raw >= today ? raw : '')

function loadDay(): string {
  try {
    return readDay(localStorage.getItem(KEY), todayIso())
  } catch {
    return ''
  }
}

/** withHike: the one kept with the hike, from before it was kept by itself */
export function useSelectedDay(link: URLSearchParams, withHike?: string) {
  const [day, selectDay] = useState(() => firstDay(link, loadDay() || withHike))
  useEffect(() => {
    try {
      if (day) localStorage.setItem(KEY, day)
      else localStorage.removeItem(KEY)
    } catch {
      // storage blocked: it lasts for the visit
    }
  }, [day])
  return { day, selectDay }
}
