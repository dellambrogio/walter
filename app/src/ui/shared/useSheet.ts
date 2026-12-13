// A bottom sheet's height on a phone (ui/shared/Sheet.tsx)

import { useEffect, useState } from 'react'
import { markSheetTap } from '../../layers/common'

export type Snap = 'peek' | 'half' | 'full'

/** A sheet's height: back to `initial` whenever `key` changes (another stage, a hike starting to be drawn…). In
 *  half, a tap on the map lowers it to the peek, to look at the map. */
export function useSheet(key: unknown, initial: Snap = 'peek'): [Snap, (snap: Snap) => void] {
  const [snap, setSnap] = useState<Snap>(initial)
  const [snapFor, setSnapFor] = useState(key)
  if (key !== snapFor) {
    setSnapFor(key)
    setSnap(initial)
  }
  useEffect(() => {
    if (snap !== 'half' || initial !== 'peek') return
    const map = document.querySelector('.map')
    const onDown = () => {
      markSheetTap() // the click that follows leaves the stage open (layers/stages.ts)
      setSnap('peek')
    }
    map?.addEventListener('pointerdown', onDown)
    return () => map?.removeEventListener('pointerdown', onDown)
  }, [snap, initial])
  return [snap, setSnap]
}

/** The sheet's classes for its panel: `sheet sheet-<snap>` */
export const sheetClass = (snap: Snap) => `sheet sheet-${snap}`
