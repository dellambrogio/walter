// The hiking trails (swissTLM3D) as our own lines, under the stages: yellow, red and blue as signposted (Wanderweg,
// Bergwanderweg, Alpinwanderweg), in the colours and width that read on each base map.

import type { ExpressionSpecification } from 'maplibre-gl'
import type * as maplibregl from 'maplibre-gl'
import { TRAIL_LINE_TILES } from '../data_providers/swisstopo/api'
import { addLayer } from '../ui/map/layerOrder'
import { HIDDEN, ROUND, show, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { tileFileUrl } from './tileFiles'

export const TRAILS: Overlay = { id: 'trails', label: 'Hiking trails', minzoom: 11, opacity: 1 }

const SOURCE_LAYER = 'trail_line' // table name, kept as the layer name by martin-cp
const CASING = 'trails-casing'
const LINE = 'trails'

type TrailStyle = {
  hiking: string
  mountain: string
  alpine: string
  opacity: number
  wider: number // px more than on the light map
  casing?: string | [hiking: string, mountain: string, alpine: string] // an outline, where the map under it is busy, or the line too pale for it
}
const CLEAR = 'rgba(0, 0, 0, 0)'
// The yellow is lost on the pale maps: a thin dark outline, for it only
const PLAIN: TrailStyle = { hiking: '#fdc200', mountain: '#ff0000', alpine: '#0000ff', opacity: 0.8, wider: 0, casing: ['#8a6a00', CLEAR, CLEAR] }
// The printed maps' own lines and rocks are dark and dense: a thin white outline sets the trails off
const PRINTED: TrailStyle = { ...PLAIN, opacity: 0.9, casing: 'rgba(255, 255, 255, 0.7)' }
const STYLES: Record<string, TrailStyle> = {
  color: PRINTED,
  'color-winter': PRINTED,
  aerial: { hiking: '#ffd21f', mountain: '#ff3b30', alpine: '#4d9bff', opacity: 1, wider: 0.5, casing: 'rgba(0, 0, 0, 0.45)' },
}
/** How the trails are drawn on a base map: for the map and its legend */
export const trailStyle = (base: string): TrailStyle => STYLES[base] ?? PLAIN

/** The three grades, easiest first */
export const TRAIL_GRADES = [
  { kind: 'Wanderweg', name: 'Hiking trail', color: 'hiking' },
  { kind: 'Bergwanderweg', name: 'Mountain trail', color: 'mountain' },
  { kind: 'Alpinwanderweg', name: 'Alpine trail', color: 'alpine' },
] as const

const byGrade = (values: (string | number)[]) =>
  ['match', ['get', 'kind'], ...TRAIL_GRADES.slice(0, 2).flatMap((g, i) => [g.kind, values[i]]), values[2]] as unknown as ExpressionSpecification
const width = (more: number): ExpressionSpecification =>
  ['interpolate', ['linear'], ['zoom'], 11, 1.6 + more, 14, 2.6 + more, 17, 5 + more]

export function addTrails({ map }: LayerContext) {
  map.addSource(TRAILS.id, { type: 'vector', url: tileFileUrl(TRAIL_LINE_TILES), attribution: '© swisstopo' })
  const line = {
    type: 'line' as const,
    source: TRAILS.id,
    'source-layer': SOURCE_LAYER,
    minzoom: TRAILS.minzoom,
    // The harder grade on top where they meet
    layout: { ...HIDDEN, ...ROUND, 'line-sort-key': byGrade([1, 2, 3]) },
  }
  addLayer(map, { ...line, id: CASING })
  addLayer(map, { ...line, id: LINE })
}

/** How strong the trails stay beside an open hike: behind it, but there to find a variant or a way down */
const FADED = 0.35

/** Shows or hides the trails, drawn for the base map; faded while a hike is open */
export function showTrails(map: maplibregl.Map, visible: boolean, base: string, faded = false) {
  const style = trailStyle(base)
  const strength = faded ? FADED : 1
  map.setPaintProperty(LINE, 'line-color', byGrade(TRAIL_GRADES.map((g) => style[g.color])))
  map.setPaintProperty(LINE, 'line-opacity', typeof style.casing === 'string' ? style.opacity * strength : byGrade([strength, style.opacity * strength, style.opacity * strength])) // the yellow solid over its outline
  map.setPaintProperty(LINE, 'line-width', width(style.wider))
  if (style.casing) {
    map.setPaintProperty(CASING, 'line-color', typeof style.casing === 'string' ? style.casing : byGrade(style.casing))
    map.setPaintProperty(CASING, 'line-width', width(style.wider + 1.6))
    map.setPaintProperty(CASING, 'line-opacity', strength)
  }
  show(map, CASING, visible && !!style.casing)
  show(map, LINE, visible)
}
