import { useEffect, useMemo, useRef, useState } from 'react'
import { DIRECTIONS, neighbours, type Direction, type Neighbour } from '../../layers/webcamNeighbours'
import type { Webcam, WebcamMapCollection } from '../../layers/webcams'
import { SwissMinimap } from './SwissMinimap'
import { useWebcamPicture, webcamCredit } from './useWebcamPicture'

type Props = {
  webcam: Webcam
  webcams: WebcamMapCollection
  onWebcam: (webcam: Webcam) => void // the camera in the direction picked
  onGo: () => void // closes it, the map on the camera shown
  onClose: () => void
}

const NAMES: Record<Direction, string> = { north: 'North', east: 'East', south: 'South', west: 'West' }
const ARROWS: Record<Direction, string> = { north: '↑', east: '→', south: '↓', west: '←' }
const KEYS: Record<string, Direction> = { ArrowUp: 'north', ArrowRight: 'east', ArrowDown: 'south', ArrowLeft: 'west' }

/**
 * The webcams over the whole window, one at a time: a panorama as high as the window, dragged or scrolled sideways.
 * North, East, South and West (or the arrow keys) go to the closest camera with a picture that way; Go there, in
 * their middle, back to the map at the one shown. A minimap of Switzerland says where that is; a click on it
 * goes to the closest camera there.
 */
export function WebcamCarousel({ webcam, webcams, onWebcam, onGo, onClose }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const around = useMemo(() => neighbours(webcams, webcam), [webcams, webcam])

  useEffect(() => ref.current?.focus(), [])
  useEffect(() => {
    // Capture phase, so Escape closes the carousel and not the panel, and the arrows don't move the map
    const onKey = (e: KeyboardEvent) => {
      const to = KEYS[e.key]
      if (e.key === 'Escape') onClose()
      else if (to && !e.altKey && !e.ctrlKey && !e.metaKey) {
        const next = around[to]
        if (next) onWebcam(next.webcam)
        e.preventDefault()
      } else return
      e.stopImmediatePropagation()
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [around, onWebcam, onClose])

  return (
    <div className="webcam-carousel" role="dialog" aria-modal="true" aria-label="Webcam carousel" tabIndex={-1} ref={ref}>
      <Picture key={`${webcam.source}:${webcam.id}`} webcam={webcam} />
      <p className="webcam-carousel-title" aria-live="polite">
        <strong>{webcam.name}</strong>
        <span>{webcamCredit(webcam)}</span>
      </p>
      <div className="webcam-carousel-pad" role="group" aria-label="The closest webcam each way">
        {DIRECTIONS.map((d) => (
          <DirectionButton key={d} direction={d} to={around[d]} onWebcam={onWebcam} />
        ))}
        <button type="button" className="webcam-carousel-go there" onClick={onGo} title={`Go to ${webcam.name} on the map`}>
          <strong>Go there</strong>
        </button>
      </div>
      <SwissMinimap webcam={webcam} webcams={webcams} onWebcam={onWebcam} />
      <button type="button" className="webcam-carousel-close" onClick={onClose} aria-label="Close the carousel" title="Close the carousel">
        ×
      </button>
    </div>
  )
}

function DirectionButton({ direction, to, onWebcam }: { direction: Direction; to: Neighbour | null; onWebcam: (webcam: Webcam) => void }) {
  const km = to && `${(to.distance_m / 1000).toFixed(to.distance_m < 9950 ? 1 : 0)} km`
  const label = to ? `${NAMES[direction]}: ${to.webcam.name}, ${km}` : `No webcam further ${direction}`
  return (
    <button type="button" className={`webcam-carousel-go ${direction}`} disabled={!to} onClick={() => to && onWebcam(to.webcam)} aria-label={label} title={label}>
      <strong>
        <span aria-hidden="true">{ARROWS[direction]}</span> {NAMES[direction]}
      </strong>
      {to && (
        <span className="webcam-carousel-next">
          <span>{to.webcam.name}</span> {km}
        </span>
      )}
    </button>
  )
}

function Picture({ webcam }: { webcam: Webcam }) {
  const src = useWebcamPicture(webcam)
  const [state, setState] = useState<'loading' | 'shown' | 'failed'>('loading')
  const pano = !!webcam.cam
  return (
    <div
      className={`webcam-carousel-picture${pano ? ' pano' : ''}`}
      aria-busy={state === 'loading'}
      // A mouse drags a panorama sideways; a finger scrolls it by itself
      onPointerDown={(e) => {
        if (pano && e.pointerType === 'mouse' && e.button === 0 && e.target instanceof HTMLImageElement) e.currentTarget.setPointerCapture(e.pointerId)
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.scrollLeft -= e.movementX
      }}
    >
      {state === 'failed' ? (
        <p>This webcam’s image could not be loaded. Try another direction.</p>
      ) : (
        <img
          src={src}
          alt={`Latest ${pano ? '360° panorama' : 'image'} from ${webcam.name}`}
          draggable={false}
          referrerPolicy={webcam.source === 'crawl' ? 'no-referrer' : undefined}
          onLoad={() => setState('shown')}
          onError={() => setState('failed')}
        />
      )}
      {state === 'loading' && <p className="webcam-carousel-loading">Loading…</p>}
    </div>
  )
}
