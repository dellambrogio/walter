// What's selected for the day out, in one place: the hike (or ride, or ski trail), the day and the travel. What's only open on the map, to look at, is App's

import { useCallback } from 'react'
import { todayIso } from '../ui/shared/dates'
import { useSelectedDay } from './useSelectedDay'
import { useSelectedHike } from './useSelectedHike'
import { useSelectedTravel } from './useSelectedTravel'

/** link: what the page was opened with */
export function useSelection(link: URLSearchParams) {
  const { day, selectDay } = useSelectedDay(link)
  const { select: selectHike, deselect: dropHike, ...hike } = useSelectedHike(todayIso(), day, selectDay)
  const travel = useSelectedTravel()
  const { clear } = travel
  const id = hike.way?.id
  /** Another hike in place of one starts without its day; the first one keeps a day picked before it */
  const select = useCallback<typeof selectHike>((next, ...rest) => {
    if (id && id !== next.id) selectDay('')
    selectHike(next, ...rest)
  }, [id, selectDay, selectHike])
  /** The hike, and its day and travel with it */
  const deselect = useCallback(() => {
    dropHike()
    selectDay('')
    clear()
  }, [dropHike, selectDay, clear])
  return { day, selectDay, hike: { ...hike, select, deselect }, travel }
}
export type SelectedHike = ReturnType<typeof useSelection>['hike']
