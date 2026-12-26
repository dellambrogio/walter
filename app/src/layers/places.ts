// Places along the way (OpenStreetMap): mountain huts, drinking water, viewpoints, picnic sites, shelters and mountain restaurants (which there are: swisstopo); and
// accommodation and services: hotels, guest houses, campsites, bike rental, swimming, sights and public toilets. One layer each under
// the stages, a white glyph on a coloured dot. On hover its name, kind and height; a click opens
// its panel (description, links, photos).
// The viewpoints show from afar: the best ones, spread over the map, and more on the way in, each from a zoom of its own
// (data/viewpoint). The one open in the panel always shows.

import type * as maplibregl from 'maplibre-gl'
import type { PlaceCollection, PlaceKind, PlacePick, PlaceProperties } from '../data_providers/openstreetmap/api'
import { EMPTY, HIDDEN, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { addLayer } from '../ui/map/layerOrder'
import { provideImage } from './lazyImages'

/** A white glyph in a 24×24 box: `fill` paths in white, `cut` paths in the place's colour, then `over` in white */
export type Glyph = { fill: string[]; cut?: string[]; over?: string[] }

/** attribution: when it isn't only OpenStreetMap's */
export type Place = { id: PlaceKind; label: string; color: string; minzoom: number; glyph: Glyph; attribution?: string }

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
    minzoom: 6, // the map's own limit: each has its own (shownFrom)
    glyph: {
      fill: ['M1.5 12s4-7 10.5-7 10.5 7 10.5 7-4 7-10.5 7S1.5 12 1.5 12z'],
      cut: ['M12 8a4 4 0 1 1 0 8 4 4 0 0 1 0-8z'],
      over: ['M12 10.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z'],
    },
  },
  {
    id: 'picnic',
    label: 'Picnic & fire',
    color: '#d6604d', // coral: orange read as the mountain huts' with red-green colour blindness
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
  {
    id: 'restaurants',
    label: 'Mountain restaurants',
    color: '#7a3b1d', // dark brown: darker than the huts' and the picnic sites', told apart without the hue
    minzoom: 10,
    // a fork and a knife
    glyph: { fill: ['M4.5 2h1.6v6h1.3V2H9v6h1.3V2h1.6v7.2c0 1.7-.9 2.8-2.2 3.3V22H6.7v-9.5c-1.3-.5-2.2-1.6-2.2-3.3z', 'M19 2v20h-3v-7.5h-2.3C13.7 8 15.5 3 19 2z'] },
    attribution: '© swisstopo, © OpenStreetMap contributors', // which there are, and what's known of each
  },
  // Accommodation and services
  {
    id: 'hotels',
    label: 'Hotels',
    color: '#9c2f6b',
    minzoom: 11,
    // an H, as on hotel signs (the bed is the guest houses', the house the huts')
    glyph: { fill: ['M5 3.5h3.6v6.7h6.8V3.5H19v17h-3.6v-6.7H8.6v6.7H5z'] },
  },
  {
    id: 'guesthouses',
    label: 'Guest houses & B&Bs',
    color: '#c0507c',
    minzoom: 12,
    // a bed: headboard, pillow, mattress and legs (the house is the huts')
    glyph: { fill: ['M2 5.5h2.6V19H2z', 'M4.6 13h17.4v3H4.6z', 'M19.4 16H22v3h-2.6z', 'M10.5 8.5h8a3.5 3.5 0 0 1 3.5 3.5v1H10.5z', 'M7.5 8.6a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4z'] },
  },
  {
    id: 'camping',
    label: 'Camping',
    color: '#2f7d6d',
    minzoom: 10,
    // a tent with its door open
    glyph: { fill: ['M12 3.5 22 20.5H2z'], cut: ['M12 11.5 8.2 20.5h7.6z'] },
  },
  {
    id: 'bikerental',
    label: 'Bike rental',
    color: '#3457b8',
    minzoom: 12,
    // two wheels and the frame between them
    glyph: {
      fill: ['M6 10.5a5 5 0 1 1 0 10 5 5 0 0 1 0-10z', 'M18 10.5a5 5 0 1 1 0 10 5 5 0 0 1 0-10z'],
      cut: ['M6 12.8a2.7 2.7 0 1 1 0 5.4 2.7 2.7 0 0 1 0-5.4z', 'M18 12.8a2.7 2.7 0 1 1 0 5.4 2.7 2.7 0 0 1 0-5.4z'],
      over: ['M5.2 15.1 9.6 7.2H8V5.5h4.5v1.7h-1l.9 1.6h4.4l-1-2.3h-1.3V4.8H17l3 6.9-1.5.6-.5-1.2-5.3 5.7H5.2zm4-1.6h3.5l-1.9-3.4zm3.3-3 1.6 2.9 2.8-2.9z'],
    },
  },
  {
    id: 'skirental',
    label: 'Ski rental',
    color: '#4f5bd5',
    minzoom: 11,
    // two skis crossed, their tips up
    glyph: { fill: ['M3.6 19.2 17.4 2.6l2.3 1.9L5.9 21.1z', 'M20.4 19.2 6.6 2.6 4.3 4.5l13.8 16.6z'] },
  },
  {
    id: 'swimming',
    label: 'Swimming',
    color: '#0c8fa6',
    minzoom: 11,
    // a swimmer's head over two waves
    glyph: {
      fill: [
        'M15.5 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z',
        'M2 12.5c2.5 0 2.5-1.8 5-1.8s2.5 1.8 5 1.8 2.5-1.8 5-1.8 2.5 1.8 5 1.8v2.6c-2.5 0-2.5-1.8-5-1.8s-2.5 1.8-5 1.8-2.5-1.8-5-1.8-2.5 1.8-5 1.8z',
        'M2 18c2.5 0 2.5-1.8 5-1.8s2.5 1.8 5 1.8 2.5-1.8 5-1.8 2.5 1.8 5 1.8v2.6c-2.5 0-2.5-1.8-5-1.8s-2.5 1.8-5 1.8-2.5-1.8-5-1.8-2.5 1.8-5 1.8z',
      ],
    },
  },
  {
    id: 'sights',
    label: 'Sights',
    color: '#8a7a1e', // olive: the orange-browns are the huts'
    minzoom: 11,
    // a star
    glyph: { fill: ['M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z'] },
  },
  {
    id: 'toilets',
    label: 'Toilets',
    color: '#4e6a85',
    minzoom: 12,
    // a man and a woman, a line between them
    glyph: {
      fill: [
        'M6.5 2a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2z',
        'M4 7.5h5v7.5H8v7H5v-7H4z',
        'M17.5 2a2.1 2.1 0 1 1 0 4.2 2.1 2.1 0 0 1 0-4.2z',
        'M15.6 7.5h3.8l2.6 8.5h-2.5v6h-4v-6H13z',
        'M11.3 2h1.4v20h-1.4z',
      ],
    },
  },
]

/** The map overlays, one per kind: the overlay's id is the kind's */
export const PLACE_OVERLAYS: Overlay[] = PLACES.map((p) => ({ id: p.id, label: p.label, minzoom: p.minzoom, opacity: 1 }))

const ATTRIBUTION = '© OpenStreetMap contributors'
const layerId = (kind: PlaceKind) => `place-${kind}`
export const VIEWPOINTS_LAYER = layerId('viewpoints')
const NO_LEVEL_ZOOM = 10 // a bundle from before the levels: all of them from here, as then

export function addPlaces(ctx: LayerContext, events: { onSelect: (pick: PlacePick) => void }) {
  const { map } = ctx
  for (const place of PLACES) {
    const id = layerId(place.id)
    map.addSource(id, { type: 'geojson', data: EMPTY, attribution: place.attribution ?? ATTRIBUTION })
    provideImage(map, id, () => placeImage(place), { pixelRatio: ICON_RATIO })
    addLayer(map, {
      id,
      type: 'symbol',
      source: id,
      minzoom: place.minzoom,
      layout: {
        ...HIDDEN,
        'icon-image': id,
        // Growing on from 14, so the glyph can be read when zoomed in, not only the dot's colour
        // (the viewpoints a little bigger: they show from afar)
        'icon-size':
          id === VIEWPOINTS_LAYER
            ? ['interpolate', ['linear'], ['zoom'], place.minzoom, 1, 14, 1.4, 16, 2]
            : ['interpolate', ['linear'], ['zoom'], place.minzoom, 0.8, 14, 1.2, 16, 1.8],
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
        ...(id === VIEWPOINTS_LAYER && { 'symbol-sort-key': ['-', ['coalesce', ['get', 'rank'], 0]] }), // where two touch, the better one on top
      },
      ...(id === VIEWPOINTS_LAYER && { filter: shownFrom(null) }),
    })
    hoverTooltip(ctx, [id], (f) => tooltip(place, f.properties as PlaceProperties), { cursor: 'pointer' })
    map.on('click', id, (e) => {
      const feature = e.features?.[0]
      if (!feature || ctx.busy()) return
      const [lon, lat] = (feature.geometry as GeoJSON.Point).coordinates
      ctx.popup.remove() // a tap shows the tooltip too: only the panel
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

/** The viewpoints of this zoom's level and those before it, and the open one at any zoom (as the webcams, webcams.ts) */
export function shownFrom(open: PlacePick | null): maplibregl.FilterSpecification {
  const level: maplibregl.ExpressionSpecification = ['<=', ['coalesce', ['get', 'level'], NO_LEVEL_ZOOM], ['zoom']]
  const rank = open?.kind === 'viewpoints' ? open.place.rank : undefined
  return rank === undefined ? level : ['any', level, ['==', ['get', 'rank'], rank]]
}

/** The viewpoint open in the panel stays on the map at every zoom */
export function setOpenPlace(map: maplibregl.Map, open: PlacePick | null) {
  if (map.getLayer(VIEWPOINTS_LAYER)) map.setFilter(VIEWPOINTS_LAYER, shownFrom(open))
}

/** What the place is: its detail, else its kind ("Viewpoint") */
export const placeKind = (place: Place, { detail }: PlaceProperties) => detail ?? place.label.replace(/s$/, '')

function tooltip(place: Place, props: PlaceProperties): HTMLElement {
  const kind = placeKind(place, props)
  const facts = [props.name ? kind : null, props.height_m != null ? `${props.height_m} m` : null].filter(Boolean)
  return tip(props.name ?? kind, [...facts, 'click for more'].join(' · '))
}

/** The icons' pixel ratio: drawn at 4 px a CSS px, sharp when they grow to twice their size on a 2x screen */
export const ICON_RATIO = 4

/** The glyph in white on a dot of the place's colour with a white ring, 56 px for a 14 px icon */
export function placeImage({ color, glyph }: Place): ImageData {
  const size = 14 * ICON_RATIO
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  c.scale(ICON_RATIO / 2, ICON_RATIO / 2) // drawn in a 28 px square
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
