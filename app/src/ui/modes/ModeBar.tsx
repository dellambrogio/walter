// The mode bar (spec R3): in Preview, the mode's name, its controls and its exit; in Edit, its controls alone.
// Escape leaves the mode (R4), unless typing in a field. In Navigation it's the mini dock of the open panel (a
// stage's favourite, share, clone and preview, a place's links): no name and no exit, its panel has the ×.
// Its buttons, and Edit's, have their text below their icon, sharing the width, at most 5 on a row, else on
// two rows (styles/modes.css), so they always fit.
//
// On a wide screen the mini dock and Edit's bar hang just below their panel, as wide, and follow its height; on a
// phone the panel is a sheet at the bottom, so they sit under it, above the dock, like Preview's bar.
//
// Otherwise the bar sits above the layer dock wherever that is (measured, since the dock's height follows its icon size); on a
// phone with a bottom sheet open (a webcam, a place) the dock steps aside, so the bar takes the bottom and lifts the sheet
// above itself (--mode-bar-h).

import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { sheetLayout } from '../shared/useSheet'
import { MODE_NAMES, type Mode } from './mode'
import { CloseIcon } from '../shared/CloseIcon'

type Props = {
  mode: Mode
  label?: string // the toolbar's name for screen readers; the mode's name by default
  exitLabel?: string // the ×'s
  onExit?: () => void // Escape's, and Preview's ×; Escape left alone without it
  children: ReactNode
}

const GAP = 8

// The bars on screen, each with its measuring: one leaving (Edit's, as the mini dock comes back) measures for the
// one that stays instead of taking the shared --mode-bar-h / --mode-bar-top away from under it
const placers = new Set<() => void>()

/** The panel the bar hangs under (the mini dock, Edit's): the Panorama's while it covers the bar's own, else the one before the bar */
function panelOf(bar: HTMLElement): HTMLElement | null {
  const own = bar.previousElementSibling
  return document.querySelector<HTMLElement>('.panorama-panel') ?? (own instanceof HTMLElement && own.matches('.panel') ? own : null)
}

export function ModeBar({ mode, label, exitLabel, onExit, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const bar = ref.current
    if (!bar) return
    const root = document.documentElement
    const clear = () => {
      root.style.removeProperty('--mode-bar-h')
      root.style.removeProperty('--mode-bar-top')
    }
    let under: HTMLElement | null = null // the panel watched
    const place = () => {
      const panel = mode !== 'preview' && !sheetLayout() ? panelOf(bar) : null
      if (panel !== under) {
        if (under) watch.unobserve(under)
        if (panel) watch.observe(panel)
        under = panel
      }
      if (panel && bar.offsetParent) {
        const box = bar.offsetParent.getBoundingClientRect()
        const at = panel.getBoundingClientRect()
        bar.style.width = `${Math.round(at.width)}px`
        // its right edge the panel's, in CSS: they move together when a drawer opens or closes
        bar.style.left = 'auto'
        bar.style.right = 'var(--panel-right)'
        bar.style.transform = 'none'
        bar.style.top = `${Math.round(at.bottom - box.top + GAP)}px`
        bar.style.bottom = 'auto'
        clear() // nothing above the dock to stay clear of
        return
      }
      bar.style.width = bar.style.left = bar.style.right = bar.style.transform = bar.style.top = ''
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
    const watch = new ResizeObserver(() => place())
    place()
    placers.add(place)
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
      else clear()
    }
  }, [mode])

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
      {mode === 'preview' && <span className="mode-name">{MODE_NAMES[mode]}</span>}
      <div className="mode-controls">{children}</div>
      {mode === 'preview' && onExit && (
        <button type="button" className="mode-exit pill" onClick={onExit} aria-label={exitLabel} title={exitLabel}>
          <CloseIcon />
        </button>
      )}
    </div>
  )
}
