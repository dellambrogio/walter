// A bottom sheet's height on a phone (ui/shared/Sheet.tsx); for a stage, also its panel on a wider screen: the
// summary card alone (peek) or the whole panel (full)

import { useCallback, useEffect, useState } from 'react'
import { markSheetTap } from '../../layers/common'

export type Snap = 'peek' | 'half' | 'full'

const SNAPS: Snap[] = ['peek', 'half', 'full']

/** The phone's layout, where the panels are bottom sheets (App.css) */
export const sheetLayout = (): boolean => typeof matchMedia === 'function' && matchMedia('(max-width: 720px)').matches

const storageKey = (name: string) => `walter.sheet.${name}.${sheetLayout() ? 'phone' : 'desktop'}`

/** The height last picked for this kind of panel in this layout, if any */
function remembered(name: string | undefined): Snap | null {
  if (!name) return null
  try {
    const snap = localStorage.getItem(storageKey(name)) as Snap | null
    return snap && SNAPS.includes(snap) ? snap : null
  } catch {
    return null // storage blocked
  }
}

/** A sheet's height: back to `initial` whenever `key` changes (another stage, a hike starting to be drawn…). In
 *  half, a tap on the map lowers it to the peek, to look at the map. With `remember` (a name for the kind of panel),
 *  it opens instead at the height last picked for it, kept in this browser for the phone and the desktop apart (the
 *  desktop opens whole until a height is picked); the map's tap lowering it doesn't count as a pick, nor does the
 *  third value, which opens a folded sheet to show something in it. */
export function useSheet(key: unknown, initial: Snap = 'peek', remember?: string): [Snap, (snap: Snap) => void, () => void] {
  const start = () => remembered(remember) ?? (remember && !sheetLayout() ? 'full' : initial)
  const [snap, setSnapState] = useState<Snap>(start)
  const [snapFor, setSnapFor] = useState(key)
  if (key !== snapFor) {
    setSnapFor(key)
    setSnapState(start())
  }
  const setSnap = useCallback(
    (next: Snap) => {
      setSnapState(next)
      if (!remember) return
      try {
        localStorage.setItem(storageKey(remember), next)
      } catch {
        // storage blocked: the height just isn't remembered
      }
    },
    [remember],
  )
  useEffect(() => {
    if (snap !== 'half' || initial !== 'peek') return
    const map = document.querySelector('.map')
    const onDown = () => {
      markSheetTap() // the click that follows leaves the stage open (layers/stages.ts)
      setSnapState('peek')
    }
    map?.addEventListener('pointerdown', onDown)
    return () => map?.removeEventListener('pointerdown', onDown)
  }, [snap, initial])
  const unfold = useCallback(() => setSnapState((s) => (s !== 'peek' ? s : sheetLayout() ? 'half' : 'full')), [])
  return [sheetLayout() ? snap : 'full', setSnap, unfold] // in a wide window's column (wide.css) always whole
}

/** The sheet's classes for its panel: `sheet sheet-<snap>` */
export const sheetClass = (snap: Snap) => `sheet sheet-${snap}`
