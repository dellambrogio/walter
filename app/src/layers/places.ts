// Places along the way (OpenStreetMap): mountain huts, drinking water, viewpoints, picnic sites and shelters, one
// layer each under the stages, a white glyph on a coloured dot. On hover its name, kind and height; a click opens
// its panel (description, links, photos).

import type maplibregl from 'maplibre-gl'
import type { PlaceCollection, PlaceKind, PlacePick, PlaceProperties } from '../data_providers/openstreetmap/api'
import { EMPTY, HIDDEN, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { STAGES_BOTTOM, stageAt } from './stages'

/** A white glyph in a 24×24 box: `fill` paths in white, `cut` paths in the place's colour, then `over` in white */
export type Glyph = { fill: string[]; cut?: string[]; over?: string[] }

export type Place = { id: PlaceKind; label: string; color: string; minzoom: number; glyph: Glyph }

// In dock order. The common ones show from a closer zoom, so the map doesn't fill with dots.
export const PLACES: Place[] = [
  {
    id: 'mountainhuts',
    label: 'Mountain huts',
    color: '#c47a2c',
    minzoom: 8,
    glyph: { fill: ['M12 3 22 12h-3v9H5v-9H2z'], cut: ['M10.5 15h3v6h-3z'] },
  },
  {
    id: 'water',
    label: 'Drinking water',
    color: '#1f8fd6',
    minzoom: 12,
    glyph: { fill: ['M12 2.5c-3 4.6-7 8.8-7 12.8a7 7 0 0 0 14 0c0-4-4-8.2-7-12.8z'] },
  },
  {
    id: 'viewpoints',
    label: 'Viewpoints',
    color: '#7b52c7',
    minzoom: 10,
    glyph: {
      fill: ['M1.5 12s4-7 10.5-7 10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z'],
      cut: ['M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z'],
      over: ['M12 10.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z'],
    },
  },
  {
    id: 'picnic',
    label: 'Picnic & fire',
    color: '#e0592a',
    minzoom: 12,
    glyph: { fill: ['M12 2c.8 3.8 6.5 6.2 6.5 12.3a6.5 6.5 0 0 1-13 0c0-3 1.6-5.2 3-6.8.2 2 1 3.3 2.3 3.6-.4-3.4.2-6.6 1.2-9.1z'] },
  },
  {
    id: 'shelters',
    label: 'Shelters',
    color: '#4f8a3c',
    minzoom: 11,
    glyph: { fill: ['M1.5 19 12 4l10.5 15h-3.6L12 9 5.1 19z', 'M1.5 19.5h21v2.5h-21z'] },
  },
]

/** The map overlays, one per kind: the overlay's id is the kind's */
export const PLACE_OVERLAYS: Overlay[] = PLACES.map((p) => ({ id: p.id, label: p.label, minzoom: p.minzoom, opacity: 1 }))

const ATTRIBUTION = '© OpenStreetMap contributors'
const layerId = (kind: PlaceKind) => `place-${kind}`

export function addPlaces(ctx: LayerContext, events: { onSelect: (pick: PlacePick) => void }) {
  const { map } = ctx
  for (const place of PLACES) {
    const id = layerId(place.id)
    map.addSource(id, { type: 'geojson', data: EMPTY, attribution: ATTRIBUTION })
    map.addImage(id, dotImage(place), { pixelRatio: 2 })
    map.addLayer(
      {
        id,
        type: 'symbol',
        source: id,
        minzoom: place.minzoom,
        layout: {
          ...HIDDEN,
          'icon-image': id,
          'icon-size': ['interpolate', ['linear'], ['zoom'], place.minzoom, 0.8, 14, 1.2],
          'icon-allow-overlap': true,
          'icon-ignore-placement': true,
        },
      },
      STAGES_BOTTOM,
    )
    const skip = (e: maplibregl.MapLayerMouseEvent) => !!stageAt(map, e.point)
    hoverTooltip(ctx, [id], (f) => tooltip(place, f.properties as PlaceProperties), { cursor: 'pointer', skip })
    map.on('click', id, (e) => {
      const feature = e.features?.[0]
      if (!feature || ctx.planning() || skip(e)) return
      const [lon, lat] = (feature.geometry as GeoJSON.Point).coordinates
      events.onSelect({ kind: place.id, place: feature.properties as PlaceProperties, lon, lat })
    })
  }
}

export function setPlaces(map: maplibregl.Map, kind: PlaceKind, places: PlaceCollection) {
  setData(map, layerId(kind), places)
}

export function showPlaces(map: maplibregl.Map, kind: PlaceKind, visible: boolean) {
  show(map, layerId(kind), visible)
}

/** What the place is: its detail, else its kind ("Viewpoint") */
export const placeKind = (place: Place, { detail }: PlaceProperties) => detail ?? place.label.replace(/s$/, '')

function tooltip(place: Place, props: PlaceProperties): HTMLElement {
  const kind = placeKind(place, props)
  const facts = [props.name ? kind : null, props.height_m != null ? `${props.height_m} m` : null].filter(Boolean)
  return tip(props.name ?? kind, [...facts, 'click for more'].join(' · '))
}

/** The glyph in white on a dot of the place's colour with a white ring, 28 px for a 14 px icon */
function dotImage({ color, glyph }: Place): ImageData {
  const size = 28
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(14, 14, 13.5, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = color
  c.beginPath()
  c.arc(14, 14, 12, 0, Math.PI * 2)
  c.fill()
  c.translate(14 - 7.2, 14 - 7.2)
  c.scale(0.6, 0.6)
  c.fillStyle = '#ffffff'
  for (const d of glyph.fill) c.fill(new Path2D(d))
  c.fillStyle = color
  for (const d of glyph.cut ?? []) c.fill(new Path2D(d))
  c.fillStyle = '#ffffff'
  for (const d of glyph.over ?? []) c.fill(new Path2D(d))
  return c.getImageData(0, 0, size, size)
}
