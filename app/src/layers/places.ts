// Places along the way (OpenStreetMap): mountain huts, drinking water, viewpoints, picnic sites, shelters and mountain restaurants (which there are: swisstopo); and
// accommodation and services: hotels, guest houses, campsites, bike rental, swimming, sights and public toilets. One layer each under
// the stages, a white glyph on a dot of its family's colour (signs.ts), the minor ones a plain dot from afar. On hover its name, kind and height; a click opens
// its panel (description, links, photos).
// The viewpoints show from afar: the best ones, spread over the map, and more on the way in, each from a zoom of its own
// (data/viewpoint). The one open in the panel always shows.

import type * as maplibregl from 'maplibre-gl'
import type { PlaceCollection, PlaceKind, PlacePick, PlaceProperties } from '../data_providers/openstreetmap/api'
import { EMPTY, HIDDEN, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { addLayer } from '../ui/map/layerOrder'
import { provideImage } from './lazyImages'
import { dotThenSign, FAMILIES, ICON_RATIO, plainDotImage, SIGN_SIZE, signImage, type Glyph } from './signs'

/** attribution: when it isn't only OpenStreetMap's */
export type Place = { id: PlaceKind; label: string; color: string; minzoom: number; glyph: Glyph; attribution?: string }

// In dock order. The common ones show from a closer zoom, so the map doesn't fill with dots.
export const PLACES: Place[] = [
  {
    id: 'mountainhuts',
    label: 'Mountain huts',
    color: FAMILIES.stay,
    minzoom: 8,
    glyph: { fill: ['M12 3 22 12h-3v9H5v-9H2z'], cut: ['M10.5 15h3v6h-3z'] },
  },
  {
    id: 'water',
    label: 'Drinking water',
    color: FAMILIES.water,
    minzoom: 12,
    // a tap and its drop
    glyph: { fill: ['M8 3h7v2h-2.5v2H15a5 5 0 0 1 5 5v2h-4v-1.5a1.5 1.5 0 0 0-1.5-1.5H3V7h7.5V5H8z', 'M18 16c1.3 1.7 2 2.8 2 3.8a2 2 0 0 1-4 0c0-1 .7-2.1 2-3.8z'] },
  },
  {
    id: 'viewpoints',
    label: 'Viewpoints',
    color: FAMILIES.see,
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
    color: FAMILIES.rest,
    minzoom: 12,
    glyph: { fill: ['M12 2c.8 3.8 6.5 6.2 6.5 12.3a6.5 6.5 0 0 1-13 0c0-3 1.6-5.2 3-6.8.2 2 1 3.3 2.3 3.6-.4-3.4.2-6.6 1.2-9.1z'] },
  },
  {
    id: 'shelters',
    label: 'Shelters',
    color: FAMILIES.rest,
    minzoom: 11,
    // a roof on two posts, a bench under it (the tent is the camping's)
    glyph: { fill: ['M1.5 10.5 12 3l10.5 7.5V13h-21z', 'M4 13h2.6v8.5H4z', 'M17.4 13H20v8.5h-2.6z', 'M8.5 16.5h7v2.2h-7z'] },
  },
  {
    id: 'restaurants',
    label: 'Mountain restaurants',
    color: FAMILIES.stay,
    minzoom: 10,
    // a fork and a knife
    glyph: { fill: ['M4.5 2h1.6v6h1.3V2H9v6h1.3V2h1.6v7.2c0 1.7-.9 2.8-2.2 3.3V22H6.7v-9.5c-1.3-.5-2.2-1.6-2.2-3.3z', 'M19 2v20h-3v-7.5h-2.3C13.7 8 15.5 3 19 2z'] },
    attribution: '© swisstopo, © OpenStreetMap contributors', // which there are, and what's known of each
  },
  // Accommodation and services
  {
    id: 'hotels',
    label: 'Hotels',
    color: FAMILIES.stay,
    minzoom: 11,
    // an H, as on hotel signs (the bed is the guest houses', the house the huts')
    glyph: { fill: ['M5 3.5h3.6v6.7h6.8V3.5H19v17h-3.6v-6.7H8.6v6.7H5z'] },
  },
  {
    id: 'guesthouses',
    label: 'Guest houses & B&Bs',
    color: FAMILIES.stay,
    minzoom: 12,
    // a bed: headboard, pillow, mattress and legs (the house is the huts')
    glyph: { fill: ['M2 5.5h2.6V19H2z', 'M4.6 13h17.4v3H4.6z', 'M19.4 16H22v3h-2.6z', 'M10.5 8.5h8a3.5 3.5 0 0 1 3.5 3.5v1H10.5z', 'M7.5 8.6a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4z'] },
  },
  {
    id: 'camping',
    label: 'Camping',
    color: FAMILIES.stay,
    minzoom: 10,
    // a tent with its door open
    glyph: { fill: ['M12 3.5 22 20.5H2z'], cut: ['M12 11.5 8.2 20.5h7.6z'] },
  },
  {
    id: 'bikerental',
    label: 'Bike rental',
    color: FAMILIES.service,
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
    color: FAMILIES.service,
    minzoom: 11,
    // two skis and a pole, upright (crossed they read as an ×)
    glyph: {
      fill: [
        'M6 21.5v-15c0-2.5 1-4 1.7-4s1.7 1.5 1.7 4v15z',
        'M11 21.5v-15c0-2.5 1-4 1.7-4s1.7 1.5 1.7 4v15z',
        'M17.4 3h1.5v14h1.7v1.5h-1.7v3h-1.5v-3h-1.7V17h1.7z',
      ],
    },
  },
  {
    id: 'swimming',
    label: 'Swimming',
    color: FAMILIES.water,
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
    color: FAMILIES.see,
    minzoom: 11,
    // a castle's tower (a star is the favourites')
    glyph: { fill: ['M4 3h3.6v2.6h2.6V3h3.6v2.6h2.6V3H20v6.2l-2 1.8v10.5h-4V17a2 2 0 0 0-4 0v4.5H6V11L4 9.2z'] },
  },
  {
    id: 'toilets',
    label: 'Toilets',
    color: FAMILIES.service,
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
const dotId = (color: string) => `place-dot-${color}`
/** Signs at every zoom: what a day is planned around, seen from afar. The others are a plain dot until SIGNS_FROM */
const FROM_AFAR: PlaceKind[] = ['mountainhuts', 'viewpoints']
export const VIEWPOINTS_LAYER = layerId('viewpoints')
const NO_LEVEL_ZOOM = 10 // a bundle from before the levels: all of them from here, as then

export function addPlaces(ctx: LayerContext, events: { onSelect: (pick: PlacePick) => void }) {
  const { map } = ctx
  for (const place of PLACES) {
    const id = layerId(place.id)
    map.addSource(id, { type: 'geojson', data: EMPTY, attribution: place.attribution ?? ATTRIBUTION })
    provideImage(map, id, () => placeImage(place), { pixelRatio: ICON_RATIO })
    provideImage(map, dotId(place.color), () => plainDotImage(place.color), { pixelRatio: ICON_RATIO })
    addLayer(map, {
      id,
      type: 'symbol',
      source: id,
      minzoom: place.minzoom,
      layout: {
        ...HIDDEN,
        'icon-image': FROM_AFAR.includes(place.id) ? id : dotThenSign(dotId(place.color), id),
        'icon-size': place.id === 'mountainhuts' ? SIGN_SIZE.hut : SIGN_SIZE.place,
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

/** The place's sign: its glyph in white on its family's colour (signs.ts) */
export const placeImage = ({ color, glyph }: Place): ImageData => signImage(color, glyph)
