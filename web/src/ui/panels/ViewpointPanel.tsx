import type * as maplibregl from 'maplibre-gl'
import { useMemo } from 'react'
import type { PlacePick } from '../../data_providers/openstreetmap/api'
import { PLACES } from '../../layers/places'
import { PanoramaView } from '../panorama/PanoramaView'
import { useWedge } from '../panorama/usePanorama'
import { LookCard } from './LookCard'

type Props = {
  pick: PlacePick
  view?: { main: maplibregl.Map; full: boolean; onFull: () => void } // none without the Panorama
  onUp: (height: number) => void
  onClose: () => void
}

const COLOR = PLACES.find((p) => p.id === 'viewpoints')!.color

/** A viewpoint picked on the map, in a webcam's card: the panorama from there, dragged to look round, also over the whole window
 *  (ViewpointCarousel); under it what OpenStreetMap knows of it and its links. No photos: Commons' are often poor. */
export function ViewpointPanel({ pick, view, onUp, onClose }: Props) {
  const { place, lon, lat } = pick
  const at = useMemo<[number, number]>(() => [lon, lat], [lon, lat])
  const shown = !!view && !view.full
  const face = useWedge(view?.main ?? null, shown ? at : null)
  // "Belvedere", not "Viewpoint Belvedere": the line over it says what it is
  const own = place.name?.replace(/^viewpoint\b[\s:–-]*/i, '')
  const title = own ? own[0].toUpperCase() + own.slice(1) : 'Viewpoint'
  const osm = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=17/${lat}/${lon}`
  return (
    <LookCard what="viewpoint" color={COLOR} title={title} line={['Viewpoint', place.height_m != null && `${place.height_m.toLocaleString('de-CH')} m`].filter(Boolean).join(' · ')}
      onFull={view?.onFull} onUp={onUp} onClose={onClose}
      picture={view && <div className="look-pano">{shown && <PanoramaView main={view.main} at={at} startBearing={view.main.getBearing()} facing={place.facing} sunAltitude={null} onFace={face} />}</div>}>
      {place.description && <p>{place.description}</p>}
      {place.hours && <p title="As mapped on OpenStreetMap: may be out of date">Opening hours: {place.hours}</p>}
      <p className="muted look-credit">
        {place.url && <a href={place.url} target="_blank" rel="noopener noreferrer">Website ↗</a>}
        {place.wikipedia && <a href={place.wikipedia} target="_blank" rel="noopener noreferrer">Wikipedia ↗</a>}
        <a href={osm} target="_blank" rel="noopener noreferrer" title="This place on OpenStreetMap">© OpenStreetMap contributors{place.name_from === 'swisstopo' && ', name © swisstopo'} ↗</a>
      </p>
    </LookCard>
  )
}
