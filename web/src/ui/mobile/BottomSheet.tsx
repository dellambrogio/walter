import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CloseIcon } from '../shared/CloseIcon'

/** A sheet from the bottom, in the body: over the tabs too, wherever it's opened from: the layers, the filters, a choice. × , a tap beside it or Escape closes it */
export function BottomSheet({ title, onClose, extra, foot, children }: { title: string; onClose: () => void; extra?: ReactNode; foot?: ReactNode; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null
    ref.current?.focus({ preventScroll: true })
    return () => before?.isConnected ? before.focus({ preventScroll: true }) : undefined
  }, [])
  useEffect(() => {
    // Capture phase, so Escape closes the sheet and not the hike behind it
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopImmediatePropagation()
      onClose()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [onClose])
  return createPortal(
    <div className="m-shell">
      <div className="m-shade" aria-hidden="true" onClick={onClose} />
      <section className="m-sheet" role="dialog" aria-modal="true" aria-label={title} tabIndex={-1} ref={ref}>
        <header>
          <h2>{title}</h2>
          {extra}
          <button type="button" className="close pill" aria-label="Close" onClick={onClose}><CloseIcon /></button>
        </header>
        <div className="m-sheet-body">{children}</div>
        {foot && <footer>{foot}</footer>}
      </section>
    </div>,
    document.body,
  )
}
