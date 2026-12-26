// The avalanche bulletin (SLF, data_providers/slf): its warning regions coloured by today's danger level (the
// European scale's colours; the higher where the morning and the afternoon differ, both then on the label), under
// the trails; on hover the region, its level or levels and its avalanche problems; a click opens the bulletin on SLF's site. Loaded when the layer is first turned on.

import type * as maplibregl from 'maplibre-gl'
import { ATTRIBUTION, BULLETIN_PAGE, fetchAvalanches, ratingText, type DangerLevel } from '../data_providers/slf/api'
import { EMPTY, HIDDEN, INK, hoverTooltip, setData, show, tip, alive, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { stageAt } from './stages'
import { addLayer } from '../ui/map/layerOrder'

export const AVALANCHES: Overlay = { id: 'avalanches', label: 'Avalanches', minzoom: 0, opacity: 1, attribution: ATTRIBUTION }

const SOURCE = 'avalanches'
const FILL = 'avalanches-fill'
const LINE = 'avalanches-line'
const LABEL = 'avalanches-label'

/** The danger levels' colours (EAWS): none, low, moderate, considerable, high, very high */
export const DANGER_COLORS = ['rgba(0,0,0,0)', '#ccff66', '#ffff00', '#ff9900', '#ff0000', '#a00000'] as const

let loaded = false
const contexts = new WeakMap<maplibregl.Map, LayerContext>()

export function addAvalanches(ctx: LayerContext) {
  contexts.set(ctx.map, ctx)
}

function ensureAvalanches(map: maplibregl.Map) {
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
  const skip = (e: maplibregl.MapLayerMouseEvent) => !!stageAt(map, e.point)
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

function tooltip(p: { name: string; level: DangerLevel; label: string; halves: string; problems: string }): HTMLElement {
  const danger = p.halves ? p.halves.split('\n') : [p.level ? `Danger ${ratingText(p)}` : ratingText(p)]
  return tip(p.name, ...danger, ...(p.problems ? p.problems.split('\n') : []), 'Click for the bulletin (SLF)')
}
