// Back (a phone's button or gesture) with a sheet open: to the sheet it was opened from, or it closes; never out of the page.
// Each sheet has a history entry for its depth: the menu 1, a page of it 2, a choice there 3. All are made as one goes in, with a tap: a
// browser skips an entry made without one.

import { useEffect, useRef } from 'react'
import { isOwnState, ownState } from '../shared/deeplink'

const depthOf = (state: unknown): number => {
  const sheet = isOwnState(state) ? (state as { sheet?: unknown }).sheet : 0
  return typeof sheet === 'number' ? sheet : 0
}

// The sheet on the screen: one at a time, as a page replaces the one it was opened from
let shown: { depth: number } | null = null
let timer: number | undefined
let going = false

/** Left with its own ‹ or ×, not with Back: the entries above the sheet that's there now go. A tick late, once for all that changed */
function settle() {
  window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    const over = depthOf(window.history.state) - (shown?.depth ?? 0)
    if (over <= 0 || going) return
    going = true
    const arrived = () => {
      going = false
      settle() // closed meanwhile
    }
    window.addEventListener('popstate', arrived, { once: true })
    window.history.go(-over)
  })
}

export function useSheetHistory(depth: number, back: () => void) {
  const latest = useRef(back)
  useEffect(() => {
    latest.current = back
  })
  useEffect(() => {
    const me = { depth }
    shown = me
    for (let d = depthOf(window.history.state) + 1; d <= depth; d++) {
      // The mark of a hike's card below it stays (useLinkHistory): Back to it leaves that open
      window.history.pushState(ownState(window.history.state, { sheet: d }), '', window.location.href)
    }
    settle()
    const onBack = (e: PopStateEvent) => {
      if (isOwnState(e.state) && depthOf(e.state) < depth) latest.current()
    }
    window.addEventListener('popstate', onBack)
    return () => {
      window.removeEventListener('popstate', onBack)
      if (shown === me) shown = null
      settle()
    }
  }, [depth])
}
