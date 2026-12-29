// How good the views along each hike are, 0 to 100, by stage id (data/viewpoint/panorama.py): for the sorts Panorama and
// Best for this day

import { useEffect, useState } from 'react'
import { getOptionalJson } from '../../data_providers/bundle'

export type Panoramas = Record<string, number>

/** null: none in the bundle (one from before them) */
export const fetchPanoramas = () => getOptionalJson<Panoramas>('panorama.json')

/** Loaded once wanted; null until then, or without them */
export function usePanoramas(wanted: boolean): Panoramas | null {
  const [scores, setScores] = useState<Panoramas | null>(null)
  useEffect(() => {
    if (!wanted) return
    let live = true
    fetchPanoramas().then((found) => live && setScores(found))
    return () => {
      live = false
    }
  }, [wanted])
  return scores
}
