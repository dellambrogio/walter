import type * as maplibregl from 'maplibre-gl'
import { useCallback, useMemo } from 'react'
import type { PlaceCollection, PlaceFeature, PlacePick } from '../../data_providers/openstreetmap/api'
import type { LonLat } from '../../data_providers/swisstopo/geo'
import { aroundPlace, closestOf, type Direction } from '../../layers/neighbours'
import { PanoramaView } from '../panorama/PanoramaView'
import type { Spot } from '../panorama/SpotMarkers'
import { distance } from '../lookat/geo'
import { SPOTS_WITHIN } from '../lookat/visibility'
import { KEY_TURN } from '../panorama/view'
import { Carousel } from './Carousel'

type Props = {
  pick: PlacePick
  viewpoints: PlaceCollection
  main: maplibregl.Map
  sunAltitude: number | null
  onViewpoint: (pick: PlacePick) => void
  onGo: () => void // closes it, the map on the viewpoint shown
  onClose: () => void
}

/** Nearer than this another viewpoint has nearly the same view: the next one that way instead */
const APART_M = 1000

const pickOf = (f: PlaceFeature): PlacePick => ({ kind: 'viewpoints', place: f.properties, lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] })
const nameOf = (f: PlaceFeature) => f.properties.name ?? 'Viewpoint'
const nothing = () => {}

/** The viewpoints over the whole window, one at a time (Carousel.tsx): the panorama, dragged to look round */
export function ViewpointCarousel({ pick, viewpoints, main, sunAltitude, onViewpoint, onGo, onClose }: Props) {
  const { place, lon, lat } = pick
  // Shift and an arrow: the panorama turned (as its own arrow keys do)
  const move = useCallback((to: Direction) => {
    const [round, up] = { north: [0, 1], east: [1, 0], south: [0, -1], west: [-1, 0] }[to]
    document.querySelector('.viewpoint-carousel .panorama-view')?.dispatchEvent(new CustomEvent('panorama-turn', { detail: [round * KEY_TURN, up * KEY_TURN] }))
  }, [])
  const at = useMemo<[number, number]>(() => [lon, lat], [lon, lat])
  const around = useMemo(() => {
    const near = aroundPlace(viewpoints.features, at, APART_M)
    const to = (d: Direction) => {
      const n = near[d]
      return n && { name: nameOf(n.item).replace(/^viewpoint\s+/i, ''), distance_m: n.distance_m, go: () => onViewpoint(pickOf(n.item)) }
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
      credit={<span>{place.height_m != null && `${place.height_m.toLocaleString('de-CH')} m · `}© swisstopo, OpenStreetMap</span>}>
      <PanoramaView main={main} at={at} startBearing={main.getBearing()} facing={place.facing} sunAltitude={sunAltitude} onFace={nothing} spots={spots} onSpot={toSpot} />
    </Carousel>
  )
}
