// Where the map goes at the start, round the start station (startRegion.ts): as the Welcome closes, and for who was here before once
// the list is loaded, when nothing in it is in the first view. Not once the visitor has touched anything.

import { useCallback, useEffect, useState } from 'react'
import type { BBox } from '../../data_providers/swisstopo/api'
import type { Origin } from '../../storage/store'
import { regionBox, regionWithOne } from './startRegion'

const TOUCHES = ['pointerdown', 'wheel', 'keydown'] as const

/** first: the station the map starts round, without a Welcome; listed: what the activity lists, null while loading */
export function useStartRegion(first: () => Origin | null, listed: { bbox: BBox }[] | null) {
  const [region, setRegion] = useState<BBox | null>(null)
  const [waiting, setWaiting] = useState(first) // the station, until the list is there
  useEffect(() => {
    if (!waiting) return
    const stop = () => setWaiting(null)
    TOUCHES.forEach((t) => window.addEventListener(t, stop, { capture: true, passive: true }))
    return () => TOUCHES.forEach((t) => window.removeEventListener(t, stop, { capture: true }))
  }, [waiting])
  if (waiting && listed) {
    setWaiting(null)
    const wide = regionWithOne(waiting, listed.map((l) => l.bbox))
    if (wide.join() !== regionBox(waiting).join()) setRegion(wide) // else it's there already
  }
  const goTo = useCallback((origin: Origin) => {
    setRegion(regionBox(origin))
    setWaiting(origin)
  }, [])
  return { region, goTo }
}
