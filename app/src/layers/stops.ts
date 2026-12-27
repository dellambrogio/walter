// The public transport stops (Federal Office of Transport), our own symbols: a white glyph on a rounded square in the
// colour of what serves the stop, the same as the trip's vehicles (red trains, yellow buses, blue trams, dark lifts).
// Stations, lifts and piers from zoom 10, bus and tram stops from 12 (there are ~23,000 of them). On hover the stop's
// name and what serves it. With a bundle without the stops (older than stops.json), FOT's own map tiles instead.
// (The stops a hike starts and ends at come from transport.opendata.ch, see myHikes.ts and data_providers/sbb.)

import type * as maplibregl from 'maplibre-gl'
import type { StopMode, StopRow } from '../data_providers/bav/api'
import { SWISS_BOUNDS, wmts } from '../basemap/basemaps'
import { EMPTY, HIDDEN, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { drawGlyph, ICON_RATIO, SIGN_PX, type Glyph } from './signs'
import { stageAt } from './stages'
import { addLayer } from '../ui/map/layerOrder'
import { provideImage } from './lazyImages'

export const STOPS: Overlay = { id: 'stops', label: 'ÖV stops', minzoom: 10, opacity: 1 }

export type StopSymbol = { id: string; label: string; modes: StopMode[]; color: string; ink?: string; major: boolean; glyph: Glyph }

const TRAIN_RED = '#eb0000'
const POST_YELLOW = '#ffcc00'
export const TRAM_BLUE = '#0072ce'
export const LIFT_DARK = '#1d2a3a'

// The symbols, in the legend's order; a stop shows its main mode's (the first of its modes)
export const STOP_SYMBOLS: StopSymbol[] = [
  {
    id: 'train',
    label: 'Train station',
    modes: ['train', 'rack', 'metro'],
    color: TRAIN_RED,
    major: true,
    // a train from the front: its windscreen, two lights, on the rails
    glyph: {
      fill: ['M7 2.5h10a3.5 3.5 0 0 1 3.5 3.5v10a3 3 0 0 1-3 3h-11a3 3 0 0 1-3-3V6A3.5 3.5 0 0 1 7 2.5z', 'M6.8 19.5h2.6l-2 3H4.8z', 'M17.2 19.5h-2.6l2 3h2.6z'],
      cut: ['M6 5.8h12v5.4H6z', 'M8 13.4a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z', 'M16 13.4a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z'],
    },
  },
  {
    id: 'funicular',
    label: 'Funicular',
    modes: ['funicular'],
    color: LIFT_DARK,
    major: true,
    // a car climbing its track
    glyph: {
      fill: ['M2 20.2 22 8.6v2.4L2 22.6z', 'M5 12.8 17.5 5.5v10.2L5 18.2z'],
      cut: ['M7 13.2 15.5 8.3v3.6L7 15.8z'],
    },
  },
  {
    id: 'cablecar',
    label: 'Cable car, gondola',
    modes: ['cablecar', 'elevator'],
    color: LIFT_DARK,
    major: true,
    // a cabin hanging from its cable
    glyph: {
      fill: ['M2 4.6 22 1.4v1.8L2 6.4z', 'M11.2 3.6h1.6v4h-1.6z', 'M7 7.5h10a2.5 2.5 0 0 1 2.5 2.5v8.5a3 3 0 0 1-3 3h-9a3 3 0 0 1-3-3V10A2.5 2.5 0 0 1 7 7.5z'],
      cut: ['M6.6 10h10.8v4.6H6.6z'],
    },
  },
  {
    id: 'chairlift',
    label: 'Chairlift',
    modes: ['chairlift'],
    color: LIFT_DARK,
    major: true,
    // a chair hanging from its cable: the hanger, the back and the seat
    glyph: { fill: ['M2 4.6 22 1.4v1.8L2 6.4z', 'M15.6 3.4h1.8v13.4h-1.8z', 'M6 8.5h2.2v8.3H6z', 'M6 14.6h11.4v2.4H6z', 'M8.5 19h9v2.2h-9z'] },
  },
  {
    id: 'boat',
    label: 'Boat',
    modes: ['boat'],
    color: '#1f6f9a',
    major: true,
    // a lake steamer: funnel, deck and hull
    glyph: { fill: ['M8.5 4.5h3.2v4.2H8.5z', 'M5.5 9.5h12v4h-12z', 'M1.5 14.5h21l-3.6 6h-13.8z'] },
  },
  {
    id: 'tram',
    label: 'Tram stop',
    modes: ['tram'],
    color: TRAM_BLUE,
    major: false,
    // a tram from the front, its pantograph on top
    glyph: {
      fill: ['M8 1.5h8v1.6H8z', 'M11.2 3h1.6v2h-1.6z', 'M7.5 5h9a3 3 0 0 1 3 3v9a2.5 2.5 0 0 1-2.5 2.5H7A2.5 2.5 0 0 1 4.5 17V8a3 3 0 0 1 3-3z', 'M7.5 19.5h2.4l-1.4 3H6.1z', 'M16.5 19.5h-2.4l1.4 3h2.4z'],
      cut: ['M6.8 7.6h10.4v5H6.8z', 'M8.4 14.4a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6z', 'M15.6 14.4a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6z'],
    },
  },
  {
    id: 'bus',
    label: 'Bus stop',
    modes: ['bus'],
    color: POST_YELLOW,
    ink: '#1d1d1b', // a dark bus on the yellow, as on the PostBus stops
    major: false,
    // a bus from the front: windscreen, lights, wheels
    glyph: {
      fill: ['M6 2.5h12a2.5 2.5 0 0 1 2.5 2.5v13.5h-17V5A2.5 2.5 0 0 1 6 2.5z', 'M4.5 18h4v3.5h-4z', 'M15.5 18h4v3.5h-4z'],
      cut: ['M5.6 5.4h12.8v6.4H5.6z', 'M7.6 13.6a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8z', 'M16.4 13.6a1.4 1.4 0 1 1 0 2.8 1.4 1.4 0 0 1 0-2.8z'],
    },
  },
]

const MODE_NAMES: Record<StopMode, string> = {
  train: 'Train', rack: 'Rack railway', metro: 'Metro', funicular: 'Funicular', cablecar: 'Cable car', chairlift: 'Chairlift',
  boat: 'Boat', tram: 'Tram', bus: 'Bus', elevator: 'Lift',
}
const SYMBOL_OF = Object.fromEntries(STOP_SYMBOLS.flatMap((s) => s.modes.map((m) => [m, s]))) as Record<StopMode, StopSymbol>

const SOURCE = 'stops'
const LAYERS = { major: 'stops-major', minor: 'stops' }
const TILES = 'overlay-stops' // FOT's tiles, when the bundle has no stops
const ATTRIBUTION = '© FOT (BAV)'
const imageId = (s: StopSymbol) => `stop-${s.id}`

/** What serves a stop, in words: "Tram · Bus" */
export const stopModes = (modes: string) => modes.split(',').map((m) => MODE_NAMES[m as StopMode] ?? m).join(' · ')

/** The stops as points: their name, modes, symbol, and whether it's a major one (a station, a lift, a pier) */
export function stopFeatures(rows: StopRow[]): GeoJSON.FeatureCollection<GeoJSON.Point> {
  return {
    type: 'FeatureCollection',
    features: rows.flatMap(([lon, lat, name, modes]) => {
      const symbol = SYMBOL_OF[modes.split(',')[0] as StopMode]
      if (!symbol) return []
      return [{
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [lon, lat] },
        properties: { name, modes, symbol: symbol.id, major: symbol.major },
      }]
    }),
  }
}

/** FOT's tiles (without the bundle's stops): their source and its name for the loading indicator */
export const STOP_TILES = { [TILES]: 'Stops' }

// The train stations stand out among the stops: a day's trip starts and ends there
const px = (size: number) => size / SIGN_PX
const STATION_SIZE: maplibregl.ExpressionSpecification = ['interpolate', ['linear'], ['zoom'],
  10, ['match', ['get', 'symbol'], 'train', px(15), px(12.5)],
  14, ['match', ['get', 'symbol'], 'train', px(22), px(18)],
  16, ['match', ['get', 'symbol'], 'train', px(25), px(21)]]
const STOP_SIZE: maplibregl.ExpressionSpecification = ['interpolate', ['linear'], ['zoom'], 12, px(14), 14, px(18), 16, px(21)]

export function addStops(ctx: LayerContext) {
  const { map } = ctx
  map.addSource(TILES, { type: 'raster', tiles: [wmts('ch.bav.haltestellen-oev', 'png')], tileSize: 256, bounds: SWISS_BOUNDS, attribution: ATTRIBUTION })
  addLayer(map, { id: TILES, type: 'raster', source: TILES, minzoom: 11, layout: HIDDEN })
  map.addSource(SOURCE, { type: 'geojson', data: EMPTY, attribution: ATTRIBUTION })
  for (const s of STOP_SYMBOLS) provideImage(map, imageId(s), () => stopImage(s), { pixelRatio: ICON_RATIO })
  for (const [id, major, minzoom] of [[LAYERS.major, true, 10], [LAYERS.minor, false, 12]] as const) {
    addLayer(map, {
      id,
      type: 'symbol',
      source: SOURCE,
      minzoom,
      filter: ['==', ['get', 'major'], major],
      layout: {
        ...HIDDEN,
        'icon-image': ['concat', 'stop-', ['get', 'symbol']],
        'icon-size': major ? STATION_SIZE : STOP_SIZE,
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    })
  }
  const skip = (e: maplibregl.MapLayerMouseEvent) => !!stageAt(map, e.point)
  hoverTooltip(ctx, [LAYERS.major, LAYERS.minor], (f) => tip(String(f.properties.name), stopModes(String(f.properties.modes))), { skip })
}

export function setStops(map: maplibregl.Map, rows: StopRow[]) {
  setData(map, SOURCE, stopFeatures(rows))
}

/** Shows or hides the stops: our symbols, or FOT's tiles when the bundle has none (stops null) */
export function showStops(map: maplibregl.Map, visible: boolean, stops: StopRow[] | null | undefined) {
  show(map, TILES, visible && stops === null)
  show(map, LAYERS.major, visible && stops !== null)
  show(map, LAYERS.minor, visible && stops !== null)
}

/** The glyph on a rounded square of the symbol's colour with a white ring, 56 px for a 14 px icon */
export function stopImage({ color, ink = '#ffffff', glyph }: Pick<StopSymbol, 'color' | 'ink' | 'glyph'>): ImageData {
  const size = SIGN_PX * ICON_RATIO
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  c.scale(ICON_RATIO / 2, ICON_RATIO / 2) // drawn in a 28 px square
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.roundRect(0.5, 0.5, 27, 27, 7)
  c.fill()
  c.fillStyle = color
  c.beginPath()
  c.roundRect(2, 2, 24, 24, 5.5)
  c.fill()
  c.translate(14 - 7.8, 14 - 7.8)
  c.scale(0.65, 0.65)
  drawGlyph(c, glyph, ink, color)
  return c.getImageData(0, 0, size, size)
}
