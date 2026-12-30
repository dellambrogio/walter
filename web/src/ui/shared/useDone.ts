import { useMemo, useSyncExternalStore } from 'react'
import { loadDone, onDoneChange } from '../../storage/done'

/** The ids of the stages marked as done (storage/done.ts), kept up to date, as a set */
export function useDone(): ReadonlySet<string> {
  const ids = useSyncExternalStore(onDoneChange, loadDone)
  return useMemo(() => new Set(ids), [ids])
}
