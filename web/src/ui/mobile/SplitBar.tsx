import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { fitShare, loadShare, saveShare, USUAL } from './split'

const STEP = 0.05 // an arrow key

/** Between the list and what's opened from it, in a wide window's column: dragged, or with the arrow keys, it gives more room to one or the
 *  other; a double click puts it back. What's over and under it follows --split (styles/wide.css) */
export function SplitBar() {
  const bar = useRef<HTMLDivElement>(null)
  const [share, setShare] = useState(loadShare)
  const dragged = useRef<number | null>(null) // from the pointer to the bar's top
  useLayoutEffect(() => { document.documentElement.style.setProperty('--split', String(share)) }, [share])
  // The column under the tabs, and the share that fits in it
  const column = () => {
    const top = document.querySelector('.m-tabs')!.getBoundingClientRect().bottom
    return { top, height: window.innerHeight - top }
  }
  useEffect(() => {
    const fit = () => setShare((s) => fitShare(s, column().height))
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])
  const to = (next: number, keep = true) => {
    const fitted = fitShare(next, column().height)
    setShare(fitted)
    if (keep) saveShare(fitted)
  }
  const onPointerDown = (e: PointerEvent) => {
    if (e.button) return
    dragged.current = e.clientY - bar.current!.getBoundingClientRect().top
    bar.current!.setPointerCapture(e.pointerId)
  }
  const onPointerMove = (e: PointerEvent) => {
    if (dragged.current === null) return
    const { top, height } = column()
    to((e.clientY - dragged.current - top) / height, false)
  }
  const onPointerUp = () => {
    if (dragged.current === null) return
    dragged.current = null
    saveShare(share)
  }
  const onKeyDown = (e: KeyboardEvent) => {
    const by = { ArrowUp: -STEP, ArrowDown: STEP }[e.key]
    if (!by) return
    e.preventDefault()
    to(share + by)
  }
  return (
    <div ref={bar} className="m-split" role="separator" aria-orientation="horizontal" aria-label="The list and the details: how much room each has" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(share * 100)}
      tabIndex={0} title="Drag to resize; double-click to put it back" onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp} onKeyDown={onKeyDown} onDoubleClick={() => to(USUAL)}><span /></div>
  )
}
