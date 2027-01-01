// The selected day, YYYY-MM-DD, '' until one is picked: the day out's, everywhere the app goes by one (Plan, the forecast's layers, the filters, links)

import { useCallback, useState } from 'react'
import { loadWeekday, saveWeekday } from '../storage/store'
import { nextWeekday, todayIso } from '../ui/shared/dates'

/** Without one picked: none, but for the next usual weekday, if one is set in the settings (0 Sunday … 6 Saturday) */
export const usualDay = (weekday: number | null, now = new Date()): string => (weekday === null ? '' : nextWeekday(weekday, now))

/** At the start the link's day, if it hasn't gone by */
export const firstDay = (linked: string, weekday: number | null, now = new Date()): string => (linked >= todayIso(now) ? linked : usualDay(weekday, now))

/** linked: the link's day, '' none */
export function useSelectedDay(linked: string) {
  const [day, selectDay] = useState(() => firstDay(linked, loadWeekday()))
  /** The usual hiking weekday, null: none. Saved, and the day goes to the next one */
  const changeWeekday = useCallback((weekday: number | null) => {
    saveWeekday(weekday)
    selectDay(usualDay(weekday))
  }, [])
  return { day, selectDay, changeWeekday }
}
