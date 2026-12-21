import { useEffect, useState } from 'react'
import type { PlacePick } from '../../data_providers/openstreetmap/api'
import { fetchPlacePhotos, type Photo } from '../../data_providers/wikimedia/api'
import { ModeBar } from '../modes/ModeBar'
import { PanoramaIcon } from '../panorama/PanoramaButton'
import { PLACES, placeKind } from '../../layers/places'

type Props = { pick: PlacePick; onClose: () => void; onPanorama?: () => void } // onPanorama: the view from here (a viewpoint's)

/** A place picked on the map (a viewpoint, hut, fountain…): what OpenStreetMap knows of it, its links, and
 *  openly licensed photos of it from Wikimedia Commons, scrollable sideways. A new place remounts it (key). */
export function PlacePanel({ pick, onClose, onPanorama }: Props) {
  const { kind, place, lon, lat } = pick
  const what = placeKind(PLACES.find((p) => p.id === kind)!, place)
  const [photos, setPhotos] = useState<Photo[] | null | 'failed'>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchPlacePhotos([lon, lat], place.commons, controller.signal)
      .then(setPhotos)
      .catch((e: Error) => e.name !== 'AbortError' && setPhotos('failed'))
    return () => controller.abort()
  }, [lon, lat, place.commons])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const osm = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=17/${lat}/${lon}`
  return (
    <>
      <aside className="panel place-panel" aria-live="polite">
        <button className="close" onClick={onClose} aria-label="Close place">
          ×
        </button>
        <h2>{place.name ?? what}</h2>
        <p className="muted">
          {[place.name ? what : null, place.height_m != null ? `${place.height_m.toLocaleString('de-CH')} m` : null].filter(Boolean).join(' · ')}
        </p>
        {place.description && <p className="place-description">{place.description}</p>}
        <h3 className="place-photos-title">Photos</h3>
        {photos === null && <p className="muted">Looking for photos…</p>}
        {photos === 'failed' && <p className="muted">Photos unavailable (Wikimedia Commons not reachable)</p>}
        {Array.isArray(photos) && photos.length === 0 && <p className="muted">No photos taken here on Wikimedia Commons yet</p>}
        {Array.isArray(photos) && photos.length > 0 && (
          <div className="place-photos">
            {photos.map((p) => (
              <figure key={p.page}>
                <a href={p.page} target="_blank" rel="noopener noreferrer" title={p.description || p.title}>
                  <img src={p.thumb} alt={p.description || p.title} loading="lazy" />
                </a>
                <figcaption className="muted">
                  {p.author} ·{' '}
                  {p.licence_url ? (
                    <a href={p.licence_url} target="_blank" rel="noopener noreferrer">
                      {p.licence}
                    </a>
                  ) : (
                    p.licence
                  )}
                </figcaption>
              </figure>
            ))}
          </div>
        )}
        <p className="muted webcam-credit">© OpenStreetMap contributors · photos from Wikimedia Commons</p>
      </aside>
      <ModeBar mode="navigation" label="Place actions">
        {onPanorama && kind === 'viewpoints' && (
          <button type="button" onClick={onPanorama} aria-label="See the view from here" title="See the view from here">
            <PanoramaIcon />
            <span className="bar-label">See the view from here</span>
          </button>
        )}
        {place.wikipedia && (
          <a href={place.wikipedia} target="_blank" rel="noopener noreferrer">
            Wikipedia ↗
          </a>
        )}
        {place.url && (
          <a href={place.url} target="_blank" rel="noopener noreferrer">
            Website ↗
          </a>
        )}
        <a href={osm} target="_blank" rel="noopener noreferrer">
          OpenStreetMap ↗
        </a>
      </ModeBar>
    </>
  )
}
