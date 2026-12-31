import { useEffect, useEffectEvent, useRef, type ReactNode } from 'react'
import { FullSizeIcon } from '../shared/FullSizeIcon'
import { CloseIcon } from '../shared/CloseIcon'
import { Handle } from '../shared/Handle'
import { useHandle } from '../shared/useHandle'
import { useWide } from '../shared/useWide'

type Props = {
  what: string // "webcam", "viewpoint": for the labels
  color: string
  line: string // what it is, over its name
  title: string
  picture: ReactNode
  onFull?: () => void // over the whole window; no button without it
  onUp: (height: number) => void // it's there, this high: the map can make room
  onClose: () => void
  children: ReactNode // under the picture
}

/** The card of a place to look from (a webcam, a viewpoint), in a hike's frame: its name, its picture from edge to edge, its notes.
 *  On a phone its handle closes it, tapped or dragged down; in a wide window it's in the column, with a ×. */
export function LookCard({ what, color, line, title, picture, onFull, onUp, onClose, children }: Props) {
  const wide = useWide()
  const swipe = useHandle({ what: '.m-card', onDown: onClose })
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])
  const up = useEffectEvent(onUp)
  // How much of the map it covers, for what floats above it and what the map is moved to show
  useEffect(() => {
    const card = ref.current
    if (!card) return
    const root = document.documentElement
    const observer = new ResizeObserver(() => root.style.setProperty('--sheet-peek', `${card.offsetHeight}px`))
    observer.observe(card)
    up(card.offsetHeight)
    return () => {
      observer.disconnect()
      root.style.removeProperty('--sheet-peek')
    }
  }, [])
  return (
    <div className="m-shell">
      <aside className={`m-card look-card ${what}-panel`} aria-live="polite" ref={ref}>
        <div className="m-drag" {...(wide ? {} : swipe)}>
          <div className="m-card-head">
            {!wide && <Handle label={`Close ${what}`} onTap={onClose} />}
            <p className="muted"><span className="swatch" style={{ background: color }} /> {line}</p>
            {wide && <button type="button" className="close pill" aria-label={`Close ${what}`} onClick={onClose}><CloseIcon /></button>}
          </div>
          <h2>{title}</h2>
        </div>
        {picture && (
          <div className="look-picture">
            {picture}
            {onFull && <button type="button" className="look-full" aria-label="Full screen" title="Full screen" onClick={onFull}><FullSizeIcon /></button>}
          </div>
        )}
        {children}
      </aside>
    </div>
  )
}
