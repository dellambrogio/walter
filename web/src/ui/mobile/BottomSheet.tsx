import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { createPortal } from 'react-dom'
import { useSheetHistory } from './useSheetHistory'
import { CloseIcon } from '../shared/CloseIcon'
import { Handle } from '../shared/Handle'
import { useHandle } from '../shared/useHandle'
import { useWide } from '../shared/useWide'

/** A sheet from the bottom, in the body: over the tabs too, wherever it's opened from: the layers, the filters, a choice. Its handle (a tap, or dragged down; a × in a wide window) or a tap beside it closes it;
 *  ‹ goes back to the one it was opened from. So do Escape and a phone's Back, which close one opened from none. depth: how many sheets deep it is. aboveTabs: on a phone it stands on the tabs, which stay in use. tall: the same height whatever is in it, for a field to stay above the keyboard.
 *  Without onClose nothing closes it: it's there until it has its answer, or its tab is left, as a phone's Back does then (onLeave).
 *  In a wide window a dialog in the middle, or `at` a place of its own (wide.css): the menu under the logo (its title only read out), Layers under its button; the filters in the column, where the map stays free to use */
export function BottomSheet({ title, onClose, onLeave, onBack, depth = onBack ? 2 : 1, tall, at, aboveTabs, extra, foot, children }: { title: string; onClose?: () => void; onLeave?: () => void; onBack?: () => void; depth?: number; tall?: boolean; at?: 'menu' | 'tools' | 'column'; aboveTabs?: boolean; extra?: ReactNode; foot?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  const wide = useWide()
  const beside = wide && at === 'column'
  const drag = useHandle({ what: '.m-sheet', onDown: () => onClose?.() })
  useSheetHistory(depth, onBack ?? onClose ?? onLeave ?? (() => {}))
  // How tall it is, for the notifications to be above it
  useLayoutEffect(() => {
    const sheet = ref.current
    if (!sheet) return
    const watch = new ResizeObserver(() => document.documentElement.style.setProperty('--m-sheet-h', `${sheet.offsetHeight + (aboveTabs ? document.querySelector<HTMLElement>('.m-tabs')?.offsetHeight ?? 0 : 0)}px`))
    watch.observe(sheet)
    return () => watch.disconnect()
  }, [aboveTabs])
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    ref.current?.focus({ preventScroll: true })
    return () => before?.isConnected ? before.focus({ preventScroll: true }) : undefined
  }, [])
  useEffect(() => {
    // Capture phase, so Escape closes the sheet and not the hike behind it; one sheet at a time
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !(onBack ?? onClose)) return
      e.stopImmediatePropagation()
      if (onBack) onBack()
      else onClose?.()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose, onBack])
  return createPortal(
    <div className="m-shell">
      {!beside && <div className={`m-shade${at ? ' clear' : ''}${aboveTabs ? ' above-tabs' : ''}`} aria-hidden="true" onClick={onClose} />}
      <section className={`m-sheet${tall ? ' tall' : ''}${at ? ` at-${at}` : ''}${aboveTabs ? ' above-tabs' : ''}`} role="dialog" aria-modal={!beside && !aboveTabs} aria-label={title} tabIndex={-1} ref={ref}>
        <header className={wide || !onClose ? undefined : 'm-drag'} {...(wide || !onClose ? {} : drag)}>
          {!wide && onClose && <Handle label="Close" onTap={onClose} />}
          {onBack && <button type="button" className="m-back" aria-label="Back" onClick={onBack}><ChevronLeft size={24} aria-hidden="true" /></button>}
          {at !== 'menu' && <h2>{title}</h2>}
          {extra}
          {wide && onClose && <button type="button" className="close pill" aria-label="Close" onClick={onClose}><CloseIcon /></button>}
        </header>
        <div className="m-sheet-body">{children}</div>
        {foot && <footer>{foot}</footer>}
      </section>
    </div>,
    document.body,
  )
}
