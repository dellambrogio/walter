// The results' panel, the hikes' and the trails': on a phone a bottom sheet; on a wider screen with a detail panel's head
// (grip, + and –, ×) and foot, and three heights: whole, half, a single result (ui/shared/Sheet.tsx).

import { type ReactNode, useLayoutEffect, useRef } from 'react'
import { SheetFoot, SheetHead } from '../shared/Sheet'
import { sheetClass, sheetLayout, type Snap } from '../shared/useSheet'

const PHONE: Snap[] = ['half', 'full']
const DESKTOP: Snap[] = ['peek', 'half', 'full'] // peek: a single result

type Props = {
  snap: Snap
  onSnap: (snap: Snap) => void
  visible: boolean
  onClose: () => void
  selectedId: string | null
  rows: unknown // the list: another one, another single result
  children: ReactNode
}

export function ResultsSheet({ snap, onSnap, visible, onClose, selectedId, rows, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const phone = sheetLayout()
  const snaps = phone ? PHONE : DESKTOP
  const single = snap === 'peek'

  // The single result: the open one if it's listed, else the one at the top of the list; the list as tall as it
  useLayoutEffect(() => {
    const list = ref.current?.querySelector<HTMLElement>('.results > ol')
    if (!single || !list) return
    const top = list.getBoundingClientRect().top
    const buttons = [...list.querySelectorAll<HTMLElement>('li button')]
    const row = (buttons.find((b) => b.classList.contains('selected')) ?? buttons.find((b) => b.getBoundingClientRect().bottom > top + 20))?.parentElement
    if (!row) return
    list.style.height = `${row.offsetHeight}px`
    list.scrollTop += row.getBoundingClientRect().top - top
    return () => {
      list.style.height = ''
    }
  }, [single, selectedId, rows])

  // – at half, + at half: gone once clicked, and the focus with it; on the grip, so the arrow keys go on (resultKeys.ts)
  const before = useRef(snap)
  useLayoutEffect(() => {
    if (before.current === snap) return
    before.current = snap
    if (document.activeElement === document.body) ref.current?.querySelector<HTMLElement>('.sheet-grip')?.focus({ preventScroll: true })
  }, [snap])

  return (
    <div ref={ref} className={`sidebar-cards desk-sheet ${sheetClass(snap)}${visible ? ' shown' : ''}`} inert={!visible}>
      <SheetHead snap={snap} onSnap={onSnap} snaps={snaps} what="results" steps={!phone}
        onDismiss={phone ? onClose : undefined} onClose={phone ? undefined : onClose} closeLabel="Close results" />
      {children}
      <SheetFoot snap={snap} onSnap={onSnap} snaps={snaps} steps what="results" />
    </div>
  )
}
