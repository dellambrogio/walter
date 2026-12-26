import type * as maplibregl from 'maplibre-gl'
import { useEffect, useMemo, useState } from 'react'
import type { PlacePick } from '../../data_providers/openstreetmap/api'
import { BarLink, FullSizeIcon, GlobeIcon, PhotosIcon } from '../modes/BarLink'
import { ModeBar } from '../modes/ModeBar'
import { PanoramaIcon } from '../panorama/PanoramaButton'
import { PanoramaView } from '../panorama/PanoramaView'
import { useWedge } from '../panorama/usePanorama'
import { PLACES, placeKind } from '../../layers/places'
import { Section } from '../sections/Section'
import { SheetBody, SheetFoot, SheetHead, SheetSummary } from '../shared/Sheet'
import { sheetClass, sheetLayout, useSheet } from '../shared/useSheet'
import { lookOf, none, type Look } from './look'
import { usePlacePhotos, type PlacePhotos } from './usePlacePhotos'

type Props = {
  pick: PlacePick
  onClose: () => void
  /** For a viewpoint's view; none without it */
  panorama?: {
    main: maplibregl.Map
    sunAltitude: number | null
    look: Look | null // what was picked with the switch, here or full screen
    onLook: (look: Look) => void
    full: boolean
    onFull: (look: Look) => void
  }
}

/** A place picked on the map (a viewpoint, hut, fountain…): what OpenStreetMap knows of it, its links, and
 *  openly licensed photos of it from Wikimedia Commons, scrollable sideways. Laid out as a stage's panel (its head,
 *  its type, its name, its sections). A viewpoint's also switches between the panorama from there and
 *  the photos, and shows them full screen (ViewpointCarousel). A new place remounts it (key). */
export function PlacePanel({ pick, onClose, panorama }: Props) {
  const { kind, place, lon, lat } = pick
  const type = PLACES.find((p) => p.id === kind)!
  const what = placeKind(type, place)
  const height = place.height_m != null ? `${place.height_m.toLocaleString('de-CH')} m` : null
  // As a stage's: on a phone a bottom sheet opened as its summary card, on a wider screen whole or folded to the card
  const [snap, setSnap] = useSheet(`${kind}:${lon},${lat}`, 'peek', 'place')
  const photos = usePlacePhotos(pick, panorama?.full)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // A viewpoint's: its panorama or its photos, by a switch; at first the panorama. The
  // panorama's map is made only once the panel is up (not under a phone's summary card), then kept when it's folded
  const view = kind === 'viewpoints' ? panorama : undefined
  const look = lookOf(view?.look ?? null, photos)
  const [raised, setRaised] = useState(snap !== 'peek')
  if (snap !== 'peek' && !raised) setRaised(true)
  const shown = !!view && look === 'panorama' && raised && !view.full
  const at = useMemo<[number, number]>(() => [lon, lat], [lon, lat])
  const face = useWedge(view?.main ?? null, shown ? at : null)
  const commons = !view || look === 'photos'

  const facts = (place.description || place.wikipedia || height || place.hours) && (
    <>
      {(place.description || place.wikipedia) && (
        <p className="stage-line">
          {place.description}
          {place.description && place.wikipedia && ' '}
          {place.wikipedia && (
            <a href={place.wikipedia} target="_blank" rel="noopener noreferrer" title="Its Wikipedia article">
              Wikipedia ↗
            </a>
          )}
        </p>
      )}
      {height && (
        <dl className="stats">
          <div>
            <dt>Height</dt>
            <dd>{height}</dd>
          </div>
        </dl>
      )}
      {place.hours && (
        <dl className="stats place-hours">
          <div>
            <dt title="As mapped on OpenStreetMap: may be out of date">Opening hours</dt>
            {place.hours.split('; ').map((line, i) => <dd key={i}>{line}</dd>)}
          </div>
        </dl>
      )}
    </>
  )

  // The mini dock's Panorama and Photos: up from a phone's summary card, the panorama to the full height (half would cut it)
  const pickLook = (to: Look) => {
    view?.onLook(to)
    if (snap === 'peek' || (to === 'panorama' && snap === 'half')) setSnap('full')
  }

  const osm = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=17/${lat}/${lon}`
  return (
    <>
      <aside className={`panel place-panel desk-sheet ${sheetClass(snap)}`} aria-live="polite">
        <SheetHead snap={snap} onSnap={setSnap} snaps={sheetLayout() ? undefined : ['peek', 'full']} onClose={onClose} closeLabel="Close place" onFull={view ? () => view.onFull(look) : undefined} what="place"
          summary={<SheetSummary swatch={type.color} title={place.name ?? what} line={[place.name ? what : null, height].filter(Boolean).join(' · ')} />} />
        <SheetBody>
          <p className="eyebrow">
            <span className="swatch" style={{ background: type.color }} />
            {what}
          </p>
          {/* without a name, its type above is all there is to say: no title */}
          {place.name && (facts ? <Section className="route-head" title={place.name}>{facts}</Section> : (
            <section className="fold route-head">
              <h3 className="fold-head">{place.name}</h3>
            </section>
          ))}
          {!place.name && facts}
          {view ? (
            <section className="fold place-look">
              {look === 'photos' && <Photos photos={photos} />}
              {shown && (
                <PanoramaView main={view.main} at={at} startBearing={view.main.getBearing()} facing={place.facing} sunAltitude={view.sunAltitude} onFace={face} />
              )}
            </section>
          ) : (
            <Section title="Photos">
              <Photos photos={photos} />
            </Section>
          )}
          <p className="muted webcam-credit">
            ©{' '}
            <a href={osm} target="_blank" rel="noopener noreferrer" title="This place on OpenStreetMap">
              OpenStreetMap contributors
            </a>
            {kind === 'restaurants' && ' · name and height © swisstopo'}
            {place.name_from === 'swisstopo' && ' · name © swisstopo'}
            {commons && ' · photos from Wikimedia Commons'}
          </p>
        </SheetBody>
        <SheetFoot snap={snap} onSnap={setSnap} what="place" />
      </aside>
      {(view || place.url) && (
        <ModeBar mode="navigation" label="Place actions">
          {view && (
            <>
              <button type="button" aria-pressed={look === 'panorama'} onClick={() => pickLook('panorama')} title="Panorama: the view from here">
                <PanoramaIcon />
                <span className="bar-label">Panorama</span>
              </button>
              <button type="button" aria-pressed={look === 'photos'} disabled={none(photos)} onClick={() => pickLook('photos')}
                title={photos === 'failed' ? 'Photos unavailable (Wikimedia Commons not reachable)' : none(photos) ? 'No photos taken here on Wikimedia Commons yet' : 'Photos taken here'}>
                <PhotosIcon />
                <span className="bar-label">{none(photos) ? 'No photos' : 'Photos'}</span>
              </button>
              <button type="button" onClick={() => view.onFull(look)} title="Full screen: the panorama or the photos over the whole window">
                <FullSizeIcon />
                <span className="bar-label">Full screen</span>
              </button>
            </>
          )}
          {place.url && <BarLink href={place.url} text="Website" title="Its website" icon={<GlobeIcon />} />}
        </ModeBar>
      )}
    </>
  )
}

function Photos({ photos }: { photos: PlacePhotos }) {
  if (photos === null) return <p className="muted">Looking for photos…</p>
  if (photos === 'failed') return <p className="muted">Photos unavailable (Wikimedia Commons not reachable)</p>
  if (!photos.length) return <p className="muted">No photos taken here on Wikimedia Commons yet</p>
  return (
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
  )
}
