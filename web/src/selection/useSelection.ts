// What's selected for the day out, in one place: the hike (or ride, or ski trail), the day and the travel. What's only open on the map, to look at, is App's

import { useCallback, useState } from 'react'
import { todayIso } from '../ui/shared/dates'
import { useSelectedDay } from './useSelectedDay'
import { loadKept, useSelectedHike } from './useSelectedHike'
import { useSelectedTravel } from './useSelectedTravel'

/** The hike and the day are apart, and the same in every tab: each changes only when someone selects or deselects it, never with the other.
    link: what the page was opened with */
export function useSelection(link: URLSearchParams) {
  const [kept] = useState(() => loadKept(todayIso()))
  const { day, selectDay } = useSelectedDay(link, kept?.day)
  const { deselect: dropHike, ...hike } = useSelectedHike(kept, day)
  const travel = useSelectedTravel()
  const { clear } = travel
  /** The hike, and its travel with it; the day stays */
  const deselect = useCallback(() => {
    dropHike()
    clear()
  }, [dropHike, clear])
  return { day, selectDay, hike: { ...hike, deselect }, travel }
}
export type SelectedHike = ReturnType<typeof useSelection>['hike']
