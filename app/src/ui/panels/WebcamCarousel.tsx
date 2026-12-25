import { useCallback, useMemo, useState } from 'react'
import type { LonLat } from '../../data_providers/swisstopo/geo'
import type { Direction } from '../../layers/neighbours'
import { closestTo, neighbours, placeOf } from '../../layers/webcamNeighbours'
import { hasPicture, type Webcam, type WebcamMapCollection } from '../../layers/webcams'
import { Carousel } from './Carousel'
import { useWebcamPicture, useWebcamTaken, webcamCredit } from './useWebcamPicture'

type Props = {
  webcam: Webcam
  webcams: WebcamMapCollection
  onWebcam: (webcam: Webcam) => void // the camera in the direction picked
  onGo: () => void // closes it, the map on the camera shown
  onClose: () => void
}

/** The webcams over the whole window, one at a time (Carousel.tsx): a panorama as high as the window, dragged or
 *  scrolled sideways; only the cameras with a picture */
export function WebcamCarousel({ webcam, webcams, onWebcam, onGo, onClose }: Props) {
  const at = useMemo(() => placeOf(webcams, webcam), [webcams, webcam])
  const around = useMemo(() => {
    const near = neighbours(webcams, webcam)
    const to = (d: Direction) => {
      const n = near[d]
      return n && { name: n.webcam.name, distance_m: n.distance_m, go: () => onWebcam(n.webcam) }
    }
    return { north: to('north'), east: to('east'), south: to('south'), west: to('west') }
  }, [webcams, webcam, onWebcam])
  const dots = useMemo(() => webcams.features.filter((f) => hasPicture(f.properties)).map((f): LonLat => [f.geometry.coordinates[0], f.geometry.coordinates[1]]), [webcams])
  const closest = useCallback((where: LonLat) => {
    const to = closestTo(webcams, where)
    const toAt = to && placeOf(webcams, to)
    return to && toAt && { name: to.name, at: toAt, go: () => onWebcam(to) }
  }, [webcams, onWebcam])
  // A panorama wider than the window, moved sideways
  const slide = useCallback((to: Direction) => {
    const by = to === 'east' ? 1 : to === 'west' ? -1 : 0
    document.querySelector('.webcam-carousel-picture')?.scrollBy({ left: by * 80 })
  }, [])
  return (
    <Carousel what="webcam" label="Full-screen webcam" name={webcam.name} credit={<Credit key={`${webcam.source}:${webcam.id}`} webcam={webcam} />} at={at} around={around} dots={dots} closest={closest} onShiftArrow={slide} onGo={onGo} onClose={onClose}>
      <Picture key={`${webcam.source}:${webcam.id}`} webcam={webcam} />
    </Carousel>
  )
}

/** When it was taken, if known, and whose it is */
function Credit({ webcam }: { webcam: Webcam }) {
  const taken = useWebcamTaken(webcam, useWebcamPicture(webcam))
  return (
    <>
      {taken && <span>{taken}</span>}
      <span>{webcamCredit(webcam)}</span>
    </>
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
