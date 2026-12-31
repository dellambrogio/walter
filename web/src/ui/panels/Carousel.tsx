import { useEffect, useRef, useState, type ReactNode } from 'react'
import { MapPin } from 'lucide-react'
import type { LonLat } from '../../data_providers/swisstopo/geo'
import { DIRECTIONS, type Direction } from '../../layers/neighbours'
import { SwissMinimap } from './SwissMinimap'
import { CloseIcon } from '../shared/CloseIcon'
import { CloseHandle } from '../shared/Handle'
import { useWide } from '../shared/useWide'
import { useSheetHistory } from '../mobile/useSheetHistory'

/** Somewhere the carousel can go */
export type Stop = { name: string; at: LonLat; go: () => void }

/** Where one can go from here, each way; null where there's nothing */
export type AroundHere = Record<Direction, { name: string; distance_m: number; go: () => void } | null>

type Props = {
  what: string // "webcam", "viewpoint": for the labels
  label: string
  name: string
  credit: ReactNode // the lines under the name
  at: LonLat | null
  around: AroundHere // kept from render to render (useMemo)
  dots: LonLat[] // all of them, on the minimap
  closest: (at: LonLat) => Stop | null // where a click on the minimap goes
  className?: string
  tapHides?: boolean // on a phone a tap on the picture leaves it alone on the screen, another brings the rest back
  onShiftArrow: (to: Direction) => void // Shift and an arrow: within the picture (kept from render to render)
  onGo: () => void // closes it, the map on the one shown
  onClose: () => void
  children: ReactNode // the picture
}

const NAMES: Record<Direction, string> = { north: 'North', east: 'East', south: 'South', west: 'West' }
const ARROWS: Record<Direction, string> = { north: '↑', east: '→', south: '↓', west: '←' }
const PHONE = '(max-width: 720px), (max-height: 480px)' // as in webcams.css
const ARROW_KEYS: Record<Direction, string> = { north: 'ArrowUp', east: 'ArrowRight', south: 'ArrowDown', west: 'ArrowLeft' }
const LETTERS: Record<Direction, string> = { north: 'W', east: 'D', south: 'S', west: 'A' }
const KEYS: Record<string, Direction> = { ArrowUp: 'north', ArrowRight: 'east', ArrowDown: 'south', ArrowLeft: 'west', w: 'north', d: 'east', s: 'south', a: 'west' }

/**
 * A picture over the whole window, one place at a time (the webcams', the viewpoints' panorama). North, East, South and
 * West (or the arrow keys, or W A S D) go to the closest place that way, with Shift they move within the picture; Go there, in their middle, back to the map at the one
 * shown. A minimap of Switzerland says where that is; a click on it goes to the closest place there.
 * On a phone (webcams.css) the four buttons say only the way, beside the minimap at the bottom, a pin at the top is Go there, and Back closes it.
 */
export function Carousel({ what, label, name, credit, at, around, dots, closest, className = '', tapHides, onShiftArrow, onGo, onClose, children }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [bare, setBare] = useState(false)
  const wide = useWide()
  useSheetHistory(1, onClose)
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
    <div className={`webcam-carousel ${className}${bare ? ' bare' : ''}`} role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={ref}
      onClick={(e) => tapHides && matchMedia(PHONE).matches && (e.target as Element).closest('.webcam-carousel-picture') && setBare(!bare)}>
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
      <button type="button" className="webcam-carousel-map" onClick={onGo} aria-label="Show on the map" title="Show on the map"><MapPin size={20} aria-hidden="true" /></button>
      {at && <SwissMinimap name={name} at={at} dots={dots} closest={closest} />}
      {!wide && <CloseHandle what=".webcam-carousel" label={`Close: ${label}`} onClose={onClose} />}
      {wide && <button type="button" className="webcam-carousel-close pill" onClick={onClose} aria-label={`Close: ${label}`} title="Close">
        <CloseIcon />
      </button>}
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
