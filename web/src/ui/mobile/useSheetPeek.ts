import { useEffect, type RefObject } from 'react'

/** How much of the map a card at the bottom covers, for what the map is moved to show (MapView's fitPadding) and what floats over it. on: while it's small */
export function useSheetPeek(ref: RefObject<HTMLElement | null>, on: boolean) {
  useEffect(() => {
    const card = ref.current
    if (!card || !on) return
    const root = document.documentElement
    const set = () => card.offsetHeight > 0 && root.style.setProperty('--sheet-peek', `${card.offsetHeight}px`)
    const observer = new ResizeObserver(set)
    set()
    observer.observe(card)
    return () => observer.disconnect()
  }, [ref, on])
  useEffect(() => () => void document.documentElement.style.removeProperty('--sheet-peek'), [])
}
