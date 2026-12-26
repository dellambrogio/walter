import { useEffect, useRef, type ReactNode } from 'react'

/** Where a menu's field is in the timeline, and the timeline's height (px) */
export type MenuAt = { top: number; bottom: number; height: number }

const MAX_PX = 250 // a longer list scrolls
const LEAST_PX = 150

function place(at?: MenuAt) {
  if (!at) return { top: 'calc(100% + 2px)', maxHeight: MAX_PX }
  const below = at.height - at.bottom
  const down = below >= MAX_PX || below >= at.top
  const maxHeight = Math.max(Math.min(down ? below : at.top, MAX_PX), LEAST_PX)
  return { maxHeight, ...(down ? { top: at.bottom } : { bottom: at.height - at.top }) }
}

/** A list pulled down from its field: under it (no `at`), or over the Plan's timeline, which stays as tall: under its field, or over it where there's more room
 *  there; a long one scrolls. Escape or a click outside closes it; onClose(true): the keyboard's focus goes back to its button */
export function CalMenu({ label, at, onClose, className = '', children }: { className?: string; label: string; at?: MenuAt; onClose: (refocus: boolean) => void; children: ReactNode }) {
  const menu = useRef<HTMLDivElement>(null)

  useEffect(() => {
    menu.current?.scrollIntoView({ block: 'nearest' }) // braces: newer browsers return a promise, not for React
  }, [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || (e.target as Element | null)?.closest?.('input, textarea')) return
      e.preventDefault()
      e.stopImmediatePropagation() // the menu only, not the panel under it
      onClose(true)
    }
    const onDown = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest?.('.cal-menu, .cal-pick[aria-expanded="true"]')) onClose(false)
    }
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('pointerdown', onDown, true)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('pointerdown', onDown, true)
    }
  }, [onClose])

  return (
    <div className={`cal-menu ${className}`} ref={menu} style={place(at)} role="group" aria-label={label}>
      {children}
    </div>
  )
}

/** A drop-down field's arrow */
export const Chevron = () => (
  <svg className="cal-chevron" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
    <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
