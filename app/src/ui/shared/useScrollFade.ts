// A row that scrolls sideways (the filter chips on a phone): it fades out at an edge with more beyond it, so it
// shows there's more to scroll to (App.css .fade-l / .fade-r)

import { useEffect, type RefObject } from 'react'

export function useScrollFade(ref: RefObject<HTMLElement | null>, shown: unknown = true) { // shown: the row is rendered
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const set = () => {
      const max = el.scrollWidth - el.clientWidth
      el.classList.toggle('fade-l', el.scrollLeft > 2)
      el.classList.toggle('fade-r', max > 2 && el.scrollLeft < max - 2)
    }
    set()
    el.addEventListener('scroll', set, { passive: true })
    const watch = new ResizeObserver(set)
    watch.observe(el)
    // chips come and go with the layers and the start station
    const kids = new MutationObserver(set)
    kids.observe(el, { childList: true, subtree: true, characterData: true })
    return () => {
      el.removeEventListener('scroll', set)
      watch.disconnect()
      kids.disconnect()
    }
  }, [ref, shown])
}
