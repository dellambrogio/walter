import { useSyncExternalStore } from 'react'
import { loadNoTransit, onNoTransitChange } from '../../storage/store'

/** Whether the days are planned without public transport (chosen in the settings), a start station set or not */
export const useNoTransit = (): boolean => useSyncExternalStore(onNoTransitChange, loadNoTransit)
