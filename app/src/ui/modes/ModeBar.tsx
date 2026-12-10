// The mode bar (spec R3): in Edit and Preview, just above the dock, the mode's name, its controls and its exit.
// Escape leaves the mode (R4), unless typing in a field. In Navigation it's the mini dock of what's open (a
// stage's favourite, share, clone and preview): no name and no exit, its panel has the ×.
//
// It sits above the layer dock wherever that is (measured, since the dock's height follows its icon size); on a
// phone with a panel open the dock steps aside, so the bar takes the bottom and lifts the panel's bottom sheet
// above itself (--mode-bar-h).

import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { MODE_NAMES, type Mode } from './mode'

type Props = {
  mode: Mode
  label?: string // the toolbar's name for screen readers; the mode's name by default
  exitLabel?: string
  onExit?: () => void // no ×, and Escape left alone, without it
  children: ReactNode
}

const GAP = 8

export function ModeBar({ mode, label, exitLabel, onExit, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const bar = ref.current
    if (!bar) return
    const root = document.documentElement
    const place = () => {
      const dock = document.querySelector<HTMLElement>('.layer-dock')
      const shown = dock && dock.offsetParent !== null && getComputedStyle(dock).display !== 'none'
      bar.style.bottom = shown ? `${window.innerHeight - dock.getBoundingClientRect().top + GAP}px` : ''
      root.style.setProperty('--mode-bar-h', `${bar.offsetHeight + (shown ? 0 : GAP)}px`)
    }
    place()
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
      root.style.removeProperty('--mode-bar-h')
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
    </div>
  )
}
