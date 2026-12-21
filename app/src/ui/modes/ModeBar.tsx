// The mode bar (spec R3): in Edit and Preview, just above the dock, the mode's name, its controls and its exit.
// Escape leaves the mode (R4), unless typing in a field. In Navigation it's the mini dock of the open panel (a
// stage's favourite, share, clone and preview, a place's links): no name and no exit, its panel has the ×.
//
// On a wide screen the mini dock hangs just below its panel, as wide, and follows its height; on a phone the
// panel is a sheet at the bottom, so the mini dock sits under it like the other bars.
//
// The bar sits above the layer dock wherever that is (measured, since the dock's height follows its icon size); on a
// phone with a bottom sheet open (a webcam, a place) the dock steps aside, so the bar takes the bottom and lifts the sheet
// above itself (--mode-bar-h).

import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { sheetLayout } from '../shared/useSheet'
import { MODE_NAMES, type Mode } from './mode'

type Props = {
  mode: Mode
  label?: string // the toolbar's name for screen readers; the mode's name by default
  exitLabel?: string
  onExit?: () => void // no ×, and Escape left alone, without it
  hint?: string // a short text beside the controls, dropped when there's no room for it
  children: ReactNode
}

const GAP = 8

// The bar is always one line (Preview's player aside). Its texts go, in this order, when the bar would be wider than its room: the hint,
// a button's note ("Link copied", class bar-note), then the mode's name; the icons stay
// (the mini dock's icons have a text beside them, class bar-label: all of them or, when they don't all fit, none)
const SQUEEZE = ['.mode-hint', '.bar-label', '.bar-note', '.mode-name']

/** Hide the bar's texts, the least needed first, until it fits its room. Measured with nothing allowed to shrink
 *  (.measuring), so a text goes before Edit's tools get narrower. */
function fit(bar: HTMLElement) {
  if (bar.classList.contains('mode-preview')) return // a player, its scrubber on a row of its own on a phone: not squeezed
  const texts = SQUEEZE.map((s) => [...bar.querySelectorAll<HTMLElement>(s)]) // each kind goes whole
  texts.flat().forEach((t) => t.classList.remove('squeezed'))
  bar.classList.add('measuring')
  for (const kind of texts) {
    if (bar.scrollWidth <= bar.clientWidth + 1) break
    kind.forEach((t) => t.classList.add('squeezed'))
  }
  bar.classList.remove('measuring')
}

// The bars on screen, each with its measuring: one leaving (Edit's, as the mini dock comes back) measures for the
// one that stays instead of taking the shared --mode-bar-h / --mode-bar-top away from under it
const placers = new Set<() => void>()

/** The panel the mini dock hangs under: the Panorama's while it covers the bar's own, else the one before the bar */
function panelOf(bar: HTMLElement): HTMLElement | null {
  const own = bar.previousElementSibling
  return document.querySelector<HTMLElement>('.panorama-panel') ?? (own instanceof HTMLElement && own.matches('.panel') ? own : null)
}

export function ModeBar({ mode, label, exitLabel, onExit, hint, children }: Props) {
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
      const panel = mode === 'navigation' && !sheetLayout() ? panelOf(bar) : null
      if (panel !== under) {
        if (under) watch.unobserve(under)
        if (panel) watch.observe(panel)
        under = panel
      }
      if (panel && bar.offsetParent) {
        const box = bar.offsetParent.getBoundingClientRect()
        const at = panel.getBoundingClientRect()
        bar.style.width = `${Math.round(at.width)}px`
        bar.style.left = `${Math.round(at.left + at.width / 2 - box.left)}px`
        bar.style.top = `${Math.round(at.bottom - box.top + GAP)}px`
        bar.style.bottom = 'auto'
        fit(bar)
        clear() // nothing above the dock to stay clear of
        return
      }
      bar.style.width = bar.style.left = bar.style.top = ''
      fit(bar)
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
    // a text coming or going (a note, the hint) changes what fits, maybe not the bar's own size
    const texts = new MutationObserver(place)
    texts.observe(bar, { childList: true, subtree: true, characterData: true })
    // A panel opening or closing hides or shows the dock on a phone
    const panels = new MutationObserver(place)
    panels.observe(document.getElementById('root') ?? document.body, { childList: true, subtree: false })
    return () => {
      watch.disconnect()
      panels.disconnect()
      texts.disconnect()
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
      {mode !== 'navigation' && <span className="mode-name">{MODE_NAMES[mode]}</span>}
      <div className="mode-controls">{children}</div>
      {hint && <p className="mode-hint">{hint}</p>}
      {onExit && (
        <button type="button" className="mode-exit" onClick={onExit} aria-label={exitLabel} title={exitLabel}>
          ×
        </button>
      )}
    </div>
  )
}
