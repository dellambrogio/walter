// The mode bar (spec R3): in Edit and Preview, just above the dock, the mode's name, its controls and its exit.
// Escape leaves the mode (R4), unless typing in a field. In Navigation it's the mini dock of what's open (a
// stage's favourite, share, clone and preview): no name and no exit, its panel has the ×.
//
// It sits above the layer dock wherever that is (measured, since the dock's height follows its icon size); on a
// phone with a bottom sheet open (a webcam, a place) the dock steps aside, so the bar takes the bottom and lifts the sheet
// above itself (--mode-bar-h).

import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { MODE_NAMES, type Mode } from './mode'

type Props = {
  mode: Mode
  label?: string // the toolbar's name for screen readers; the mode's name by default
  exitLabel?: string
  onExit?: () => void // no ×, and Escape left alone, without it
  hint?: string // a line under the controls, no wider than they are
  children: ReactNode
}

const GAP = 8

// The bars on screen, each with its measuring: one leaving (Edit's, as the mini dock comes back) measures for the
// one that stays instead of taking the shared --mode-bar-h / --mode-bar-top away from under it
const placers = new Set<() => void>()

export function ModeBar({ mode, label, exitLabel, onExit, hint, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const bar = ref.current
    if (!bar) return
    const root = document.documentElement
    const place = () => {
      const dock = document.querySelector<HTMLElement>('.layer-dock')
      const shown = dock && dock.offsetParent !== null && getComputedStyle(dock).display !== 'none'
      // Measured from the bottom of the box the bar is placed in, not window.innerHeight: on a phone that's the
      // visual viewport, which a zoom or the address bar moves away from the page's own bottom
      const bottom = ((bar.offsetParent as HTMLElement | null) ?? document.documentElement).getBoundingClientRect().bottom
      bar.style.bottom = shown ? `${Math.round(bottom - dock.getBoundingClientRect().top + GAP)}px` : ''
      root.style.setProperty('--mode-bar-h', `${bar.offsetHeight + (shown ? 0 : GAP)}px`)
      // its top, from that bottom: the map's notes (fog, wind) and a detail sheet go above it
      root.style.setProperty('--mode-bar-top', `${Math.round(bottom - bar.getBoundingClientRect().top)}px`)
    }
    place()
    placers.add(place)
    const watch = new ResizeObserver(place)
    watch.observe(bar)
    const dock = document.querySelector('.layer-dock')
    if (dock) watch.observe(dock)
    window.addEventListener('resize', place)
    // A panel opening or closing hides or shows the dock on a phone
    const panels = new MutationObserver(place)
    panels.observe(document.getElementById('root') ?? document.body, { childList: true, subtree: false })
    return () => {
      watch.disconnect()
      panels.disconnect()
      window.removeEventListener('resize', place)
      placers.delete(place)
      if (placers.size) placers.forEach((other) => other())
      else {
        root.style.removeProperty('--mode-bar-h')
        root.style.removeProperty('--mode-bar-top')
      }
    }
  }, [])

  useEffect(() => {
    if (!onExit) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      const t = e.target
      if (t instanceof HTMLInputElement || t instanceof HTMLTextAreaElement) return
      onExit()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onExit])

  return (
    <div className={`mode-bar mode-${mode}`} ref={ref} role="toolbar" aria-label={label ?? MODE_NAMES[mode]}>
      {mode !== 'navigation' && <span className="mode-name">{MODE_NAMES[mode]}</span>}
      <div className="mode-controls">{children}</div>
      {onExit && (
        <button type="button" className="mode-exit" onClick={onExit} aria-label={exitLabel} title={exitLabel}>
          ×
        </button>
      )}
      {hint && <p className="mode-hint">{hint}</p>}
    </div>
  )
}
