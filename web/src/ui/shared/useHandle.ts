// On a phone what's opened has a handle at its top in place of a ×: dragged down it goes (or folds), up it unfolds

import { useRef, type PointerEvent } from 'react'

const MOVED = 6 // px: less is a tap
const SWIPED = 50 // px: less and it springs back
const FAR = 0.5 // of its height: down this far it closes, folded or not

type Ways = {
  what: string // selector of what's dragged, round the handle
  onDown: (far: boolean) => void
  onUp?: () => void
}

/** For the head with the handle: `touch-action: none` there (.m-drag) */
export function useHandle({ what, onDown, onUp }: Ways) {
  const drag = useRef<{ y: number; el: HTMLElement; moved: boolean } | null>(null)
  const end = (e: PointerEvent, cancelled: boolean) => {
    const d = drag.current
    drag.current = null
    if (!d?.moved) return
    d.el.style.transform = ''
    const by = e.clientY - d.y
    if (cancelled || Math.abs(by) < SWIPED) return
    if (by < 0) onUp?.()
    else onDown(by > d.el.offsetHeight * FAR)
  }
  return {
    onPointerDown: (e: PointerEvent) => {
      const el = e.currentTarget.closest<HTMLElement>(what)
      if (el && e.isPrimary && e.button === 0) drag.current = { y: e.clientY, el, moved: false }
    },
    onPointerMove: (e: PointerEvent) => {
      const d = drag.current
      if (!d) return
      const by = e.clientY - d.y
      if (!d.moved && Math.abs(by) < MOVED) return
      if (!d.moved) e.currentTarget.setPointerCapture(e.pointerId) // only once it's a drag: a tap's click stays the button's
      d.moved = true
      d.el.style.transform = `translateY(${Math.max(0, by)}px)`
    },
    onPointerUp: (e: PointerEvent) => end(e, false),
    onPointerCancel: (e: PointerEvent) => end(e, true),
  }
}
