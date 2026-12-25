import type * as maplibregl from 'maplibre-gl'
import { useCallback, useMemo, useRef, useState } from 'react'
import type { PlaceCollection, PlaceFeature, PlacePick } from '../../data_providers/openstreetmap/api'
import type { LonLat } from '../../data_providers/swisstopo/geo'
import { aroundPlace, closestOf, type Direction } from '../../layers/neighbours'
import { PanoramaView } from '../panorama/PanoramaView'
import type { Spot } from '../panorama/SpotMarkers'
import { distance } from '../lookat/geo'
import { SPOTS_WITHIN } from '../lookat/visibility'
import { KEY_TURN } from '../panorama/view'
import type { Photo } from '../../data_providers/wikimedia/api'
import { Carousel } from './Carousel'
import { lookOf, type Look } from './look'
import { LookSwitch } from './LookSwitch'
import { usePlacePhotos } from './usePlacePhotos'

type Props = {
  pick: PlacePick
  viewpoints: PlaceCollection
  main: maplibregl.Map
  sunAltitude: number | null
  look: Look | null
  onLook: (look: Look) => void
  onViewpoint: (pick: PlacePick) => void
  onGo: () => void // closes it, the map on the viewpoint shown
  onClose: () => void
}

/** Nearer than this another viewpoint has nearly the same view: the next one that way instead */
const APART_M = 1000

const pickOf = (f: PlaceFeature): PlacePick => ({ kind: 'viewpoints', place: f.properties, lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] })
const nameOf = (f: PlaceFeature) => f.properties.name ?? 'Viewpoint'
const nothing = () => {}

/** The viewpoints over the whole window, one at a time (Carousel.tsx): the panorama, dragged to look round, or the
 *  photos, one at a time, by a switch kept from one viewpoint to the next */
export function ViewpointCarousel({ pick, viewpoints, main, sunAltitude, look: picked, onLook, onViewpoint, onGo, onClose }: Props) {
  const { place, lon, lat } = pick
  const photos = usePlacePhotos(pick)
  const look = lookOf(picked, photos)
  const key = `${lon},${lat}`
  const [nth, setNth] = useState({ key, i: 0 }) // the photo shown; another viewpoint starts at its first
  const i = nth.key === key ? nth.i : 0
  const list = Array.isArray(photos) ? photos : []
  const photo: Photo | undefined = list[i]
  const count = list.length
  const step = useCallback((by: number) => count > 0 && setNth((n) => ({ key, i: ((n.key === key ? n.i : 0) + by + count) % count })), [key, count])
  // Shift and an arrow: the panorama turned (as its own arrow keys do), or the next photo
  const move = useCallback((to: Direction) => {
    const [round, up] = { north: [0, 1], east: [1, 0], south: [0, -1], west: [-1, 0] }[to]
    if (look === 'photos') return void (round && step(round))
    document.querySelector('.viewpoint-carousel .panorama-view')?.dispatchEvent(new CustomEvent('panorama-turn', { detail: [round * KEY_TURN, up * KEY_TURN] }))
  }, [look, step])
  const at = useMemo<[number, number]>(() => [lon, lat], [lon, lat])
  const around = useMemo(() => {
    const near = aroundPlace(viewpoints.features, at, APART_M)
    const to = (d: Direction) => {
      const n = near[d]
      return n && { name: nameOf(n.item), distance_m: n.distance_m, go: () => onViewpoint(pickOf(n.item)) }
    }
    return { north: to('north'), east: to('east'), south: to('south'), west: to('west') }
  }, [viewpoints, at, onViewpoint])
  // The others near enough to be seen from here, marked in the panorama where they are; a click goes there
  const spots = useMemo(() => viewpoints.features.filter((f) => distance(at, f.geometry.coordinates) <= SPOTS_WITHIN).map((f) => ({ at: f.geometry.coordinates, name: nameOf(f), feature: f })), [viewpoints, at])
  const toSpot = (s: Spot) => {
    const f = spots.find((x) => x === s)?.feature
    if (f) onViewpoint(pickOf(f))
  }
  const dots = useMemo(() => viewpoints.features.map((f): LonLat => f.geometry.coordinates), [viewpoints])
  const closest = useCallback((where: LonLat) => {
    const f = closestOf(viewpoints.features, where)
    return f && { name: nameOf(f), at: f.geometry.coordinates, go: () => onViewpoint(pickOf(f)) }
  }, [viewpoints, onViewpoint])
  return (
    <Carousel what="viewpoint" label="Full-screen panorama" className="viewpoint-carousel" name={place.name ?? 'Viewpoint'} at={at} around={around} dots={dots} closest={closest} onShiftArrow={move} onGo={onGo} onClose={onClose}
      credit={look === 'panorama' ? <span>{place.height_m != null && `${place.height_m.toLocaleString('de-CH')} m · `}© swisstopo, OpenStreetMap</span> : photo && <PhotoCredit photo={photo} of={`${i + 1}/${list.length}`} />}>
      {look === 'panorama' ? (
        <PanoramaView main={main} at={at} startBearing={main.getBearing()} sunAltitude={sunAltitude} onFace={nothing} spots={spots} onSpot={toSpot} />
      ) : photo ? (
        <Picture key={photo.page} photo={photo} onStep={list.length > 1 ? step : undefined} />
      ) : (
        <div className="webcam-carousel-picture">
          <p>Looking for photos…</p>
        </div>
      )}
      <LookSwitch look={look} photos={photos} onLook={onLook} />
    </Carousel>
  )
}

function PhotoCredit({ photo, of }: { photo: Photo; of: string }) {
  return (
    <span>
      {of} · <a href={photo.page} target="_blank" rel="noopener noreferrer">{photo.author}</a> ·{' '}
      {photo.licence_url ? <a href={photo.licence_url} target="_blank" rel="noopener noreferrer">{photo.licence}</a> : photo.licence}
    </span>
  )
}

const SWIPE = 40 // px sideways

/** One photo, whole; ‹ › or a swipe for the next */
function Picture({ photo, onStep }: { photo: Photo; onStep?: (by: number) => void }) {
  const [src, setSrc] = useState(photo.large)
  const [failed, setFailed] = useState(false)
  const from = useRef<number | null>(null)
  return (
    <>
      <div className="webcam-carousel-picture viewpoint-photo"
        onPointerDown={(e) => {
          from.current = e.clientX
        }}
        onPointerUp={(e) => {
          const by = from.current === null ? 0 : e.clientX - from.current
          from.current = null
          if (Math.abs(by) > SWIPE) onStep?.(by < 0 ? 1 : -1)
        }}
        onPointerCancel={() => {
          from.current = null
        }}>
        {failed ? (
          <p>This photo could not be loaded.</p>
        ) : (
          // the large one may not exist (a small original): then the smaller
          <img src={src} alt={photo.description || photo.title} draggable={false} onError={() => (src === photo.thumb ? setFailed(true) : setSrc(photo.thumb))} />
        )}
      </div>
      {onStep && (
        <div className="panorama-turn">
          <button type="button" className="panorama-glass" onClick={() => onStep(-1)} aria-label="Previous photo" title="Previous photo">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6 8.5 12l6 6" /></svg>
          </button>
          <button type="button" className="panorama-glass" onClick={() => onStep(1)} aria-label="Next photo" title="Next photo">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9.5 6 6 6-6 6" /></svg>
          </button>
        </div>
      )}
    </>
  )
}
