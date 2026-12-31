// Phone: a detail panel (a stage, a trail, a hike, a centre) and the search results are a bottom sheet above the
// dock (App.css .sheet). A detail panel opens as a peek, its summary card (name, km · time · ascent) so the map
// shows what was picked; its head is dragged (or tapped) up to half the screen and to the full height, and down
// again. The results open at half and go away dragged down. On a wider screen the head is hidden and the panel is
// as before, but for a detail panel (.desk-sheet): there the head folds the panel to its summary card and back.
// At its top right, always in this order, in one pill (.pill, base.css): fold (an arrow, the way the
// panel goes), full screen (a viewpoint), ×; on a phone the × is only for a keyboard or a screen reader: the grip
// dragged below the peek closes it (mobile.css).

import { useLayoutEffect, useRef, type ReactNode } from 'react'

import { FullSizeIcon } from '../modes/BarLink'
import { sheetLayout, type Snap } from './useSheet'
import { CloseIcon } from './CloseIcon'

// The fold's arrow on a wide screen, where a panel hangs from the top; sheet.css turns it over on a phone
const UP = 'M6 15l6-6 6 6'
const DOWN = 'M6 9l6 6 6-6'

type Props = {
  snap: Snap
  onSnap: (snap: Snap) => void
  snaps?: Snap[] // the heights it stops at, lowest first
  onDismiss?: () => void // dragged down below its lowest height: it goes (the results; on a phone a panel, by its onClose)
  stays?: boolean // it doesn't go that way: a hike being drawn
  summary?: ReactNode // shown in the peek: the card's name and line
  onClose?: () => void // its × (the panel's own × is hidden on a phone)
  closeLabel?: string
  onFull?: () => void // over the whole window; no button without it
  steps?: boolean // three heights on a wide screen (the results): – a step smaller, + a step larger, a grip smaller, then whole
  what: string // "stage", "results"…, for the grip's label
}

/** A step smaller, and from the smallest whole again */
const stepDown = (snaps: Snap[], snap: Snap): Snap => snaps[snaps.indexOf(snap) - 1] ?? snaps[snaps.length - 1]

const MOVED = 6 // px: less is a tap
const LEAVES_MS = 350 // a dismissed sheet is off the screen by then (--drawer-move, search.css)

/** The sheet's head on a phone: a grip to drag or tap, the summary in the peek, the buttons. Hidden on a wider screen,
 *  but for a detail panel (.desk-sheet). */
export function SheetHead({ snap, onSnap, snaps = ['peek', 'half', 'full'], onDismiss, stays, summary, onClose, closeLabel = 'Close', onFull, steps = false, what }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef<{ y: number; h: number; moved: boolean } | null>(null)
  const peeks = snaps.includes('peek')

  // The peek's height, for the panel and for what floats above it (the fog note): the head's own
  useLayoutEffect(() => {
    const head = ref.current
    if (!head || !peeks || !head.closest('.panel')) return // the results, beside an open panel, leave it its own
    const root = document.documentElement
    const set = () => head.offsetHeight > 0 && root.style.setProperty('--sheet-peek', `${head.offsetHeight}px`)
    set()
    const watch = new ResizeObserver(set)
    watch.observe(head)
    return () => {
      watch.disconnect()
      root.style.removeProperty('--sheet-peek')
    }
  }, [peeks, snap])

  const panel = () => ref.current?.parentElement ?? null
  /** Each snap's height in px, as App.css gives them */
  const heights = (el: HTMLElement): Record<Snap, number> => {
    const full = parseFloat(getComputedStyle(el).maxHeight) || window.innerHeight * 0.8
    return { peek: ref.current?.offsetHeight ?? 80, half: full * 0.5, full }
  }
  const next = () => (steps ? stepDown(snaps, snap) : snaps[(snaps.indexOf(snap) + 1) % snaps.length])
  const smaller = steps ? snaps[snaps.indexOf(snap) - 1] : undefined
  const larger = steps ? snaps[snaps.indexOf(snap) + 1] : undefined

  const onPointerDown = (e: React.PointerEvent) => {
    const el = panel()
    if (!sheetLayout() && !el?.matches('.panel')) return // the results are dragged on a phone only
    if (!el || (e.target as HTMLElement).closest('.sheet-buttons, a, input, select')) return
    drag.current = { y: e.clientY, h: el.getBoundingClientRect().height, moved: false }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    const el = panel()
    if (!d || !el) return
    const dy = e.clientY - d.y
    if (!d.moved && Math.abs(dy) < MOVED) return
    if (!d.moved) ref.current?.setPointerCapture(e.pointerId) // only once it's a drag: a tap's click stays the button's
    d.moved = true
    el.classList.add('sheet-dragging')
    el.style.height = `${Math.max(24, Math.min(heights(el).full, d.h - dy))}px`
  }
  const onPointerUp = (e: React.PointerEvent) => {
    const d = drag.current
    const el = panel()
    drag.current = null
    if (!d || !el) return
    if (!d.moved) return // a tap: the grip's or the summary's click
    const h = el.getBoundingClientRect().height
    el.classList.remove('sheet-dragging')
    const at = heights(el)
    const dismiss = onDismiss ?? (sheetLayout() && !stays ? onClose : undefined)
    if (dismiss && h < at[snaps[0]] * 0.7) {
      // slides away as low as it was let go: its own height back at once, it'd grow while it goes
      setTimeout(() => { el.style.height = '' }, LEAVES_MS)
      return dismiss()
    }
    el.style.height = ''
    // the nearest, nudged the way it was flung
    const flung = e.clientY - d.y
    const target = h + (flung < 0 ? 40 : -40)
    onSnap(snaps.reduce((best, s) => (Math.abs(at[s] - target) < Math.abs(at[best] - target) ? s : best), snaps[0]))
    // the click that ends a drag isn't a tap
    const stop = (ev: Event) => ev.stopPropagation()
    window.addEventListener('click', stop, { capture: true, once: true })
    setTimeout(() => window.removeEventListener('click', stop, { capture: true }), 0)
  }

  const up = snap !== snaps[snaps.length - 1]
  const folded = snap === 'peek'
  const foldLabel = `${folded ? 'Unfold' : 'Fold'} the ${what}'s details`
  const gripLabel = (steps ? snap === snaps[0] : up) ? `Show more of the ${what}` : `Show less of the ${what}`
  return (
    <div className="sheet-head" ref={ref} onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}>
      <button type="button" className="sheet-grip" aria-label={gripLabel} title={gripLabel} aria-expanded={snap !== snaps[0]} onClick={() => onSnap(next())}>
        <span aria-hidden="true" />
      </button>
      {summary && snap === 'peek' ? (
        <button type="button" className="sheet-summary" onClick={() => onSnap(snaps[1] ?? 'half')} aria-label={`Show the ${what}'s details`}>
          {summary}
        </button>
      ) : (
        <span className="sheet-fill" />
      )}
      {onClose && (
        <div className="sheet-buttons">
          {peeks && !steps && (
            <button type="button" className="sheet-fold pill" onClick={() => onSnap(folded ? (snaps[1] ?? 'full') : 'peek')} aria-label={foldLabel} title={foldLabel} aria-expanded={!folded}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={folded ? DOWN : UP} /></svg>
            </button>
          )}
          {larger && (
            <button type="button" className="sheet-fold pill" onClick={() => onSnap(larger)} aria-label={`Show more of the ${what}`} title={`Show more of the ${what}`}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={DOWN} /></svg>
            </button>
          )}
          {smaller && (
            <button type="button" className="sheet-fold pill" onClick={() => onSnap(smaller)} aria-label={`Show less of the ${what}`} title={`Show less of the ${what}`}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d={UP} /></svg>
            </button>
          )}
          {onFull && (
            <button type="button" className="sheet-larger pill" onClick={onFull} aria-label="Full screen" title="Full screen">
              <FullSizeIcon />
            </button>
          )}
          <button type="button" className="close sheet-close pill" onClick={onClose} aria-label={closeLabel} title={closeLabel}>
            <CloseIcon />
          </button>
        </div>
      )}
    </div>
  )
}

/** A detail panel's content, between its head and its foot: on a wider screen the only part that scrolls, its scrollbar
 *  too; on a phone as if it weren't there, the whole sheet scrolls. */
export function SheetBody({ children }: { children: ReactNode }) {
  return <div className="sheet-body">{children}</div>
}

/** A detail panel's foot on a wider screen: the head's grip again, always in view while the content scrolls; a click folds
 *  the panel to its summary card, where the head opens it again (the foot isn't there). With `steps` it does what the
 *  head's grip does, at every height. Last in the panel; hidden on a phone. */
export function SheetFoot({ snap, onSnap, snaps = ['peek', 'full'], steps = false, what }: Pick<Props, 'snap' | 'onSnap' | 'snaps' | 'steps' | 'what'>) {
  if (snap === 'peek' && !steps) return null
  const label = !steps ? `Fold the ${what}'s details` : `Show ${snap === snaps[0] ? 'more' : 'less'} of the ${what}`
  return (
    <div className="sheet-foot">
      <button type="button" className="sheet-grip" aria-label={label} title={label} aria-expanded={snap !== snaps[0]}
        onClick={(e) => {
          if (!steps) e.currentTarget.closest('.panel')?.querySelector<HTMLElement>('.sheet-head .sheet-grip')?.focus() // this one goes
          onSnap(steps ? stepDown(snaps, snap) : 'peek')
        }}>
        <span aria-hidden="true" />
      </button>
    </div>
  )
}

/** A summary card's lines: the name, then km · time · ascent, then e.g. the picked connections (ui/trip/TripSummary) */
export function SheetSummary({ swatch, title, line, extra }: { swatch?: string; title: ReactNode; line: ReactNode; extra?: ReactNode }) {
  return (
    <>
      <span className="sheet-title">
        {swatch && <span className="swatch" style={{ background: swatch }} />}
        {title}
      </span>
      {line && <span className="sheet-line">{line}</span>}
      {extra}
    </>
  )
}
