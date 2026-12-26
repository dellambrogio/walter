import type { KeyboardEvent } from 'react'

const ROWS = '.results ol button:not(.disc)' // recent searches, places and hikes, as listed; not a recent one's ×

/** The arrow keys in the search, on its column: ↓ from the box goes to the first result, ↑ and ↓ move through them (↑ on
 *  the first is back in the box), Enter opens one (it's a button), and typing on a result goes on in the box. From the
 *  panel's grips and buttons, and from the box over a single result, they go on from where the list is (inList). */
export function resultKeys(e: KeyboardEvent<HTMLElement>, visible: boolean, onVisible: (visible: boolean) => void): void {
  if (e.ctrlKey || e.metaKey || e.altKey || e.nativeEvent.isComposing) return
  const column = e.currentTarget
  const box = column.querySelector<HTMLInputElement>('input.search')
  const rows = () => [...column.querySelectorAll<HTMLElement>(ROWS)].filter((row) => row.offsetParent) // not the places, hidden over a single result
  const at = rows().indexOf(e.target as HTMLElement) // -1: the box
  const onHandle = !!(e.target as HTMLElement).closest('.sheet-grip, .sheet-buttons') // a grip, + or – just clicked
  if (!box || (at < 0 && e.target !== box && !onHandle)) return // the sort menu's arrows are its own
  const go = (row: HTMLElement | undefined) => {
    row?.focus({ preventScroll: true })
    row?.scrollIntoView({ block: 'nearest' })
  }
  const single = !!column.querySelector('.sidebar-cards.sheet-peek')
  if (e.key === 'ArrowDown' || (e.key === 'ArrowUp' && (at >= 0 || onHandle))) {
    e.preventDefault()
    if (!visible) onVisible(true)
    else if (onHandle || (single && at < 0)) go(inList(rows(), single, e.key === 'ArrowDown' ? 1 : -1))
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

/** The row to go to from outside the list: the one after (or before) the open hike's or the single result, if in view;
 *  else the first in view */
function inList(rows: HTMLElement[], single: boolean, step: 1 | -1): HTMLElement | undefined {
  const inView = rows.filter((row) => {
    const list = row.closest('.results > ol, .place-results ol')?.getBoundingClientRect()
    const { top, bottom } = row.getBoundingClientRect()
    return !!list && bottom > list.top + 20 && top < list.bottom - 20 // 20 px: more than an edge of it
  })
  const from = inView.find((row) => row.classList.contains('selected')) ?? (single ? inView[0] : undefined)
  return from ? (rows[rows.indexOf(from) + step] ?? from) : inView[0]
}
