// The avalanche bulletin (SLF, data_providers/slf): its warning regions coloured by today's danger level (the
// European scale's colours; the higher where the morning and the afternoon differ, both then on the label), under
// the trails; on hover the region, its level or levels and its avalanche problems; a click opens the bulletin on SLF's site. Loaded when the layer is first turned on.
// On them, this season's avalanche accidents: a diamond each, black where someone died, with its date and place from ACCIDENT_TEXT_ZOOM (a phone has no
// tooltips); a click opens the SLF's list.

import type * as maplibregl from 'maplibre-gl'
import { ATTRIBUTION, fetchAvalanches, ratingText, type DangerLevel } from '../data_providers/slf/api'
import { ACCIDENTS_PAGE, BULLETIN_PAGE } from '../xlinks/slf'
import { accidentLines, fetchAccidents, type AccidentProperties } from '../data_providers/slf/accidents'
import { EMPTY, HIDDEN, INK, hoverTooltip, setData, show, tip, alive, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { iconAt, stageAt } from './stages'
import { addLayer } from '../ui/map/layerOrder'
import { provideImage } from './lazyImages'

export const AVALANCHES: Overlay = { id: 'avalanches', label: 'Avalanches', minzoom: 0, opacity: 1, attribution: ATTRIBUTION }

const SOURCE = 'avalanches'
const FILL = 'avalanches-fill'
const LINE = 'avalanches-line'
const LABEL = 'avalanches-label'
const ACCIDENTS = 'avalanches-accidents' // the source and its layer
const ACCIDENT_TEXT_ZOOM = 9.5 // where there's room for it
const ACCIDENT_ALL_TEXT_ZOOM = 12 // on every one

/** The danger levels' colours (EAWS): none, low, moderate, considerable, high, very high */
export const DANGER_COLORS = ['rgba(0,0,0,0)', '#ccff66', '#ffff00', '#ff9900', '#ff0000', '#a00000'] as const

let loaded = false
let accidentsLoaded = false
const contexts = new WeakMap<maplibregl.Map, LayerContext>()

export function addAvalanches(ctx: LayerContext) {
  contexts.set(ctx.map, ctx)
}

/** Adds the regions' and the accidents' layers, without their data */
export function ensureAvalanches(map: maplibregl.Map) {
  if (map.getSource(SOURCE)) return
  const ctx = contexts.get(map)
  if (!ctx) return
  map.addSource(SOURCE, { type: 'geojson', data: EMPTY, attribution: ATTRIBUTION })
  const level = ['get', 'level'] as maplibregl.ExpressionSpecification
  addLayer(map, {
    id: FILL,
    type: 'fill',
    source: SOURCE,
    layout: HIDDEN,
    paint: { 'fill-color': ['match', level, 1, DANGER_COLORS[1], 2, DANGER_COLORS[2], 3, DANGER_COLORS[3], 4, DANGER_COLORS[4], 5, DANGER_COLORS[5], DANGER_COLORS[0]], 'fill-opacity': 0.35 },
  })
  addLayer(map, { id: LINE, type: 'line', source: SOURCE, layout: HIDDEN, paint: { 'line-color': '#5a5a5a', 'line-width': 0.6, 'line-opacity': 0.6 } })
  // Each region's level as a number (2, 3+...): the colours, see-through, are close in lightness (1 and 2, 4 and 5)
  // and some can't be told apart with red-green colour blindness (cartography skill, colours.md)
  addLayer(map, {
    id: LABEL,
    type: 'symbol',
    source: SOURCE,
    filter: ['>', level, 0],
    layout: {
      ...HIDDEN,
      'text-field': ['get', 'label'],
      'text-font': ['Frutiger Neue Condensed Bold'],
      'text-size': ['interpolate', ['linear'], ['zoom'], 7, 13, 11, 15], // 10 pt at least on screen
      'text-padding': 8,
    },
    paint: { 'text-color': INK, 'text-halo-color': '#ffffff', 'text-halo-width': 1.5, 'text-opacity': 0.8 },
  })
  for (const fatal of [false, true]) provideImage(map, accidentIcon(fatal), () => accidentImage(fatal), { pixelRatio: 2 })
  map.addSource(ACCIDENTS, { type: 'geojson', data: EMPTY, attribution: 'Avalanche accidents: SLF' })
  addLayer(map, {
    id: ACCIDENTS,
    type: 'symbol',
    source: ACCIDENTS,
    layout: {
      ...HIDDEN,
      'icon-image': ['case', ['>', ['get', 'dead'], 0], accidentIcon(true), accidentIcon(false)],
      'icon-size': ['interpolate', ['linear'], ['zoom'], 7, 0.75, 10, 1],
      'icon-allow-overlap': true, // every accident shows; its text gives way
      'text-field': ['step', ['zoom'], '', ACCIDENT_TEXT_ZOOM, ['get', 'text']],
      'text-font': ['Frutiger Neue Condensed Bold'],
      'text-size': 13,
      'text-variable-anchor': ['top', 'left', 'right', 'bottom'], // the first side that's free of the map's names
      'text-radial-offset': 0.95,
      'text-justify': 'auto',
      'text-optional': true,
      'text-allow-overlap': ['step', ['zoom'], false, ACCIDENT_ALL_TEXT_ZOOM, true],
      'symbol-sort-key': ['get', 'dead'],
    },
    paint: { 'text-color': INK, 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 },
  })
  hoverTooltip(ctx, [ACCIDENTS], (f) => tip(...accidentLines(f.properties as AccidentProperties), 'Click for the season’s accidents (SLF)'), { cursor: 'pointer' })
  map.on('click', ACCIDENTS, () => {
    if (!ctx.busy()) window.open(ACCIDENTS_PAGE, '_blank', 'noopener')
  })
  // an icon (an accident, a webcam...) over the region is what's pointed at
  const skip = (e: maplibregl.MapLayerMouseEvent) => !!stageAt(map, e.point) || iconAt(map, e.point)
  hoverTooltip(ctx, [FILL], (f) => tooltip(f.properties as { name: string; level: DangerLevel; label: string; halves: string; problems: string }), { skip, cursor: 'pointer' })
  map.on('click', FILL, (e) => {
    if (ctx.busy() || skip(e)) return
    window.open(BULLETIN_PAGE, '_blank', 'noopener')
  })
}

/** Shows or hides the regions; the bulletin is fetched and layers added the first time they're shown */
export function showAvalanches(map: maplibregl.Map, visible: boolean) {
  if (!visible && !map.getSource(SOURCE)) return
  if (visible) ensureAvalanches(map)
  show(map, FILL, visible)
  show(map, LINE, visible)
  show(map, LABEL, visible)
  show(map, ACCIDENTS, visible)
  if (visible) loadAccidents(map)
  if (!visible || loaded) return
  loaded = true
  fetchAvalanches()
    .then((data) => {
      if (alive(map)) setData(map, SOURCE, data)
    })
    .catch(() => {
      loaded = false // try again next time the layer is turned on
    })
}

function loadAccidents(map: maplibregl.Map) {
  if (accidentsLoaded) return
  accidentsLoaded = true
  void fetchAccidents().then((data) => {
    if (!data) accidentsLoaded = false // try again next time the layer is turned on
    else if (alive(map)) setData(map, ACCIDENTS, data)
  })
}

const accidentIcon = (fatal: boolean) => (fatal ? 'avalanche-accident-fatal' : 'avalanche-accident')

/** An accident's symbol: a diamond with an exclamation mark, black where someone died (drawn at twice the size) */
export function accidentImage(fatal: boolean): ImageData {
  const size = 44
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  const mid = size / 2
  const diamond = (r: number, fill: string) => {
    c.fillStyle = fill
    c.beginPath()
    c.moveTo(mid, mid - r)
    c.lineTo(mid + r, mid)
    c.lineTo(mid, mid + r)
    c.lineTo(mid - r, mid)
    c.closePath()
    c.fill()
  }
  diamond(22, '#ffffff')
  diamond(19, INK)
  if (!fatal) diamond(14.5, '#ffffff')
  c.fillStyle = fatal ? '#ffffff' : INK
  c.fillRect(mid - 2, mid - 9, 4, 11)
  c.fillRect(mid - 2, mid + 5, 4, 4)
  return c.getImageData(0, 0, size, size)
}

function tooltip(p: { name: string; level: DangerLevel; label: string; halves: string; problems: string }): HTMLElement {
  const danger = p.halves ? p.halves.split('\n') : [p.level ? `Danger ${ratingText(p)}` : ratingText(p)]
  return tip(p.name, ...danger, ...(p.problems ? p.problems.split('\n') : []), 'Click for the bulletin (SLF)')
}
