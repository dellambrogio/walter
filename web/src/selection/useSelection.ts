// What's selected for the day out, in one place: the hike (or ride, or ski trail), the day and the travel. Whether its card is open is App's

import { useState } from 'react'
import { todayIso } from '../ui/shared/dates'
import { useSelectedDay } from './useSelectedDay'
import { loadKept, useSelectedHike } from './useSelectedHike'
import { useSelectedTravel } from './useSelectedTravel'

/** The hike and the day are apart, and the same in every tab: each changes only when someone selects or deselects it, never with the other.
    link: what the page was opened with */
export function useSelection(link: URLSearchParams) {
  const [kept] = useState(() => loadKept(todayIso()))
  const { day, selectDay } = useSelectedDay(link, kept?.day)
  const hike = useSelectedHike(kept, day)
  const travel = useSelectedTravel()
  return { day, selectDay, hike, travel }
}
export type SelectedHike = ReturnType<typeof useSelection>['hike']
