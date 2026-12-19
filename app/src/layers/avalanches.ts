// The avalanche bulletin (SLF, data_providers/slf): its warning regions coloured by today's danger level (the
// European scale's colours), under the trails; on hover the region, its level and its avalanche problems; a
// click opens the bulletin on SLF's site. Loaded when the layer is first turned on.

import type * as maplibregl from 'maplibre-gl'
import { ATTRIBUTION, BULLETIN_PAGE, fetchAvalanches, LEVEL_NAMES, type DangerLevel } from '../data_providers/slf/api'
import { EMPTY, HIDDEN, hoverTooltip, setData, show, tip, alive, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { stageAt } from './stages'
import { addLayer } from '../ui/map/layerOrder'

export const AVALANCHES: Overlay = { id: 'avalanches', label: 'Avalanches', minzoom: 0, opacity: 1, attribution: ATTRIBUTION }

const SOURCE = 'avalanches'
const FILL = 'avalanches-fill'
const LINE = 'avalanches-line'

/** The danger levels' colours (EAWS): none, low, moderate, considerable, high, very high */
export const DANGER_COLORS = ['rgba(0,0,0,0)', '#ccff66', '#ffff00', '#ff9900', '#ff0000', '#a00000'] as const

let loaded = false

export function addAvalanches(ctx: LayerContext) {
  const { map } = ctx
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
  const skip = (e: maplibregl.MapLayerMouseEvent) => !!stageAt(map, e.point)
  hoverTooltip(ctx, [FILL], (f) => tooltip(f.properties as { name: string; level: DangerLevel; label: string; problems: string }), { skip, cursor: 'pointer' })
  map.on('click', FILL, (e) => {
    if (ctx.busy() || skip(e)) return
    window.open(BULLETIN_PAGE, '_blank', 'noopener')
  })
}

/** Shows or hides the regions; the bulletin is fetched the first time they're shown */
export function showAvalanches(map: maplibregl.Map, visible: boolean) {
  show(map, FILL, visible)
  show(map, LINE, visible)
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

function tooltip(p: { name: string; level: DangerLevel; label: string; problems: string }): HTMLElement {
  const danger = p.level ? `Danger ${p.label} · ${LEVEL_NAMES[p.level]}` : 'No danger rating'
  return tip(p.name, danger, ...(p.problems ? p.problems.split('\n') : []), 'Click for the bulletin (SLF)')
}
