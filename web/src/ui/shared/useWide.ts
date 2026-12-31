import { useSyncExternalStore } from 'react'
import { sheetLayout } from './sheetLayout'

/** A wide window: a column on the left with the map beside it (styles/wide.css), else a phone's layout. The same test as the panels' (sheetLayout) */
export const useWide = (): boolean => useSyncExternalStore(onLayout, () => !sheetLayout())

function onLayout(changed: () => void) {
  const query = matchMedia('(max-width: 720px)')
  query.addEventListener('change', changed)
  return () => query.removeEventListener('change', changed)
}
