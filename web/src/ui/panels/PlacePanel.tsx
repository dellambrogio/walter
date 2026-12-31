import type { PlacePick } from '../../data_providers/openstreetmap/api'
import { PLACES, placeKind } from '../../layers/places'
import { LookCard } from './LookCard'
import { usePlacePhotos, type PlacePhotos } from './usePlacePhotos'

type Props = {
  pick: PlacePick
  onUp: (height: number) => void
  onClose: () => void
}

/** A place picked on the map (a hut, fountain…; a viewpoint has its own, ViewpointPanel), in a webcam's card: openly licensed photos
 *  of it from Wikimedia Commons, if there are any, swiped sideways; under them what OpenStreetMap knows of it, and its links. A new place remounts it (key). */
export function PlacePanel({ pick, onUp, onClose }: Props) {
  const { kind, place, lon, lat } = pick
  const type = PLACES.find((p) => p.id === kind)!
  const what = placeKind(type, place)
  const height = place.height_m != null ? `${place.height_m.toLocaleString('de-CH')} m` : null
  const photos = usePlacePhotos(pick)
  const osm = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=17/${lat}/${lon}`
  return (
    <LookCard what="place" color={type.color} title={place.name ?? what} line={[place.name && what, height].filter(Boolean).join(' · ') || 'Place'}
      onUp={onUp} onClose={onClose} picture={(photos === null || (photos !== 'failed' && photos.length > 0)) && <Photos photos={photos} />}>
      {place.description && <p>{place.description}</p>}
      {place.hours && (
        <section title="As mapped on OpenStreetMap: may be out of date">
          <h3>Opening hours</h3>
          {place.hours.split('; ').map((line, i) => <p key={i} className="place-hours">{line}</p>)}
        </section>
      )}
      {(place.url || place.wikipedia) && (
        <div className="m-grid m-links">
          {place.url && <a className="m-second" href={place.url} target="_blank" rel="noopener noreferrer">Website ↗</a>}
          {place.wikipedia && <a className="m-second" href={place.wikipedia} target="_blank" rel="noopener noreferrer">Wikipedia ↗</a>}
        </div>
      )}
      <p className="muted look-credit">
        <a href={osm} target="_blank" rel="noopener noreferrer" title="This place on OpenStreetMap">
          © OpenStreetMap contributors{kind === 'restaurants' ? ', name and height © swisstopo' : place.name_from === 'swisstopo' && ', name © swisstopo'} ↗
        </a>
      </p>
    </LookCard>
  )
}

function Photos({ photos }: { photos: Exclude<PlacePhotos, 'failed'> }) {
  if (photos === null) return <p className="muted place-note" role="status">Looking for photos…</p>
  return (
    <div className="place-photos">
      {photos.map((p) => (
        <figure key={p.page}>
          <a href={p.page} target="_blank" rel="noopener noreferrer" title={p.description || p.title}>
            <img src={p.thumb} alt={p.description || p.title} loading="lazy" />
          </a>
          <figcaption className="muted">
            {p.author}, Wikimedia Commons ·{' '}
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
  )
}
