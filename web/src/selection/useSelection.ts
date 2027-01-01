// What's selected for the day out, in one place: the hike (or ride, or ski trail), the day and the travel. What's only open on the map, to look at, is App's

import { useCallback } from 'react'
import { todayIso } from '../ui/shared/dates'
import { useSelectedDay } from './useSelectedDay'
import { useSelectedHike } from './useSelectedHike'
import { useSelectedTravel } from './useSelectedTravel'

/** linkedDay: the link's, '' none */
export function useSelection(linkedDay: string) {
  const { day, selectDay, changeWeekday } = useSelectedDay(linkedDay)
  const { deselect: dropHike, ...hike } = useSelectedHike(todayIso(), day, selectDay)
  const travel = useSelectedTravel()
  const { clear } = travel
  /** The hike and its travel; the day stays */
  const deselect = useCallback(() => {
    dropHike()
    clear()
  }, [dropHike, clear])
  return { day, selectDay, changeWeekday, hike: { ...hike, deselect }, travel }
}
export type SelectedHike = ReturnType<typeof useSelection>['hike']
