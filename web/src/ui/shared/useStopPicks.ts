import { useSyncExternalStore } from 'react'
import { loadStopPicks, onStopPicksChange, type EndKeys } from '../../storage/stopPicks'

/** The stops picked at a hike's two ends (storage/stopPicks.ts), kept up to date */
export function useStopPicks(ends: EndKeys): { start?: string; end?: string } {
  const picks = useSyncExternalStore(onStopPicksChange, loadStopPicks)
  return { start: picks[ends.start], end: picks[ends.end] }
}
