import { useEffect, useRef, type ReactNode } from 'react'
import type { LonLat } from '../../data_providers/swisstopo/geo'
import { DIRECTIONS, type Direction } from '../../layers/neighbours'
import { SwissMinimap } from './SwissMinimap'
import { CloseIcon } from '../shared/CloseIcon'

/** Somewhere the carousel can go */
export type Stop = { name: string; at: LonLat; go: () => void }

type Props = {
  what: string // "webcam", "viewpoint": for the labels
  label: string
  name: string
  credit: ReactNode // the lines under the name
  at: LonLat | null
  around: Record<Direction, { name: string; distance_m: number; go: () => void } | null> // kept from render to render (useMemo)
  dots: LonLat[] // all of them, on the minimap
  closest: (at: LonLat) => Stop | null // where a click on the minimap goes
  className?: string
  onShiftArrow: (to: Direction) => void // Shift and an arrow: within the picture (kept from render to render)
  onGo: () => void // closes it, the map on the one shown
  onClose: () => void
  children: ReactNode // the picture
}

const NAMES: Record<Direction, string> = { north: 'North', east: 'East', south: 'South', west: 'West' }
const ARROWS: Record<Direction, string> = { north: '↑', east: '→', south: '↓', west: '←' }
const ARROW_KEYS: Record<Direction, string> = { north: 'ArrowUp', east: 'ArrowRight', south: 'ArrowDown', west: 'ArrowLeft' }
const LETTERS: Record<Direction, string> = { north: 'W', east: 'D', south: 'S', west: 'A' }
const KEYS: Record<string, Direction> = { ArrowUp: 'north', ArrowRight: 'east', ArrowDown: 'south', ArrowLeft: 'west', w: 'north', d: 'east', s: 'south', a: 'west' }

/**
 * A picture over the whole window, one place at a time (the webcams', the viewpoints' panorama). North, East, South and
 * West (or the arrow keys, or W A S D) go to the closest place that way, with Shift they move within the picture; Go there, in their middle, back to the map at the one
 * shown. A minimap of Switzerland says where that is; a click on it goes to the closest place there.
 */
export function Carousel({ what, label, name, credit, at, around, dots, closest, className = '', onShiftArrow, onGo, onClose, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => ref.current?.focus(), [])
  useEffect(() => {
    // Capture phase, so Escape closes the carousel and not the panel, and the arrows don't move the map
    const onKey = (e: KeyboardEvent) => {
      const to = KEYS[e.key.length === 1 ? e.key.toLowerCase() : e.key] // W with Shift, or w
      if (e.key === 'Escape') onClose()
      else if (to && !e.altKey && !e.ctrlKey && !e.metaKey) {
        if (e.shiftKey) onShiftArrow(to)
        else around[to]?.go()
        e.preventDefault()
      } else return
      e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [around, onShiftArrow, onClose])

  return (
    <div className={`webcam-carousel ${className}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={ref}>
      {children}
      <p className="webcam-carousel-title" aria-live="polite">
        <strong>{name}</strong>
        {credit}
      </p>
      <div className="webcam-carousel-pad" role="group" aria-label={`The closest ${what} each way`}>
        {DIRECTIONS.map((d) => (
          <DirectionButton key={d} direction={d} to={around[d]} what={what} />
        ))}
        <button type="button" className="webcam-carousel-go there" onClick={onGo} title={`Go to ${name} on the map`}>
          <strong>Go there</strong>
        </button>
      </div>
      {at && <SwissMinimap name={name} at={at} dots={dots} closest={closest} />}
      <button type="button" className="webcam-carousel-close pill" onClick={onClose} aria-label={`Close: ${label}`} title="Close">
        <CloseIcon />
      </button>
    </div>
  )
}

function DirectionButton({ direction, to, what }: { direction: Direction; to: Props['around'][Direction]; what: string }) {
  const km = to && `${(to.distance_m / 1000).toFixed(to.distance_m < 9950 ? 1 : 0)} km`
  const label = to ? `${NAMES[direction]}: ${to.name}, ${km}` : `No ${what} further ${direction}`
  return (
    <button type="button" className={`webcam-carousel-go ${direction}`} disabled={!to} onClick={() => to?.go()} aria-label={label} aria-keyshortcuts={`${LETTERS[direction]} ${ARROW_KEYS[direction]}`} title={label}>
      <strong>
        <span aria-hidden="true">{ARROWS[direction]}</span> {NAMES[direction]} <kbd aria-hidden="true">{LETTERS[direction]}</kbd>
      </strong>
      {to && (
        <span className="webcam-carousel-next">
          <span>{to.name}</span> {km}
        </span>
      )}
    </button>
  )
}
