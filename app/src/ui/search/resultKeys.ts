import type { KeyboardEvent } from 'react'

const ROWS = '.results ol button:not(.disc)' // recent searches, places and hikes, as listed; not a recent one's ×

/** The arrow keys in the search, on its column: ↓ from the box goes to the first result, ↑ and ↓ move through them (↑ on
 *  the first is back in the box), Enter opens one (it's a button), and typing on a result goes on in the box. */
export function resultKeys(e: KeyboardEvent<HTMLElement>, visible: boolean, onVisible: (visible: boolean) => void): void {
  if (e.ctrlKey || e.metaKey || e.altKey || e.nativeEvent.isComposing) return
  const column = e.currentTarget
  const box = column.querySelector<HTMLInputElement>('input.search')
  const rows = () => [...column.querySelectorAll<HTMLElement>(ROWS)]
  const at = rows().indexOf(e.target as HTMLElement) // -1: the box
  if (!box || (at < 0 && e.target !== box)) return // the sort menu's arrows are its own
  const go = (row: HTMLElement | undefined) => {
    row?.focus({ preventScroll: true })
    row?.scrollIntoView({ block: 'nearest' })
  }
  if (e.key === 'ArrowDown' || (e.key === 'ArrowUp' && at >= 0)) {
    e.preventDefault()
    if (!visible) onVisible(true)
    else if (e.key === 'ArrowDown') go(rows()[at + 1])
    else if (at === 0) box.focus()
    else go(rows()[at - 1])
  } else if (at >= 0 && e.key === 'Enter') {
    // The row may go with the click (a place, More places): the keys go on from the box, or the first place added
    const more = (e.target as HTMLElement).classList.contains('more-places')
    window.setTimeout(() => {
      if (document.activeElement !== document.body || !column.querySelector('.sidebar-cards.shown')) return
      if (more) go(rows()[at])
      else box.focus()
    })
  } else if (at >= 0 && ((e.key.length === 1 && e.key !== ' ') || e.key === 'Backspace')) {
    box.focus() // the key's letter goes there
  }
}
