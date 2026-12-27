// The other sports, each the overlay of its own activity (ui/activities): SchweizMobil's cycling, mountain bike and skating
// routes as federal map tiles (geo.admin.ch, like the hiking trails), and the cross-country ski trails and sledge
// runs from OpenStreetMap as lines of our own (SchweizMobil's aren't open data), with their name and grading on hover.
// A line that's part of a listed trail (winter_trails.json) has no tooltip (its panel has the facts) and opens it on a
// click; the trails the filters leave out are faded, the picked one outlined.

import type * as maplibregl from 'maplibre-gl'
import { wmts } from '../basemap/basemaps'
import type { ExpressionSpecification } from 'maplibre-gl'
import type { SportCollection, SportKind, TrailDetail, TrailRow } from '../data_providers/openstreetmap/api'
import { EMPTY, HIDDEN, INK, ROUND, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { ownFeatureAt, stageAt } from './stages'
import { addLayer } from '../ui/map/layerOrder'
import { isPhone } from '../ui/shared/platform'
import { setTrailVehicles } from '../animations/vehicleAnimator'

const ASTRA = '© FEDRO / SchweizMobil'

export const CYCLING: Overlay = { id: 'cycling', label: 'Cycling routes', tiles: wmts('ch.astra.veloland', 'png'), minzoom: 7, opacity: 0.9, attribution: ASTRA }
export const MTB: Overlay = { id: 'mtb', label: 'Mountain bike routes', tiles: wmts('ch.astra.mountainbikeland', 'png'), minzoom: 7, opacity: 0.9, attribution: ASTRA }
export const SKATING: Overlay = { id: 'skating', label: 'Skating routes', tiles: wmts('ch.astra.skatingland', 'png'), minzoom: 7, opacity: 0.9, attribution: ASTRA }

export type SportLine = { id: SportKind; label: string; color: string; dash?: number[]; minzoom: number }

// Their own colours, apart from the stages' levels: ski trails turquoise (apart from the hiking greens and the picked trip's
// dark teal, #0f5257; blue vanished on the snow depth's blues), sledge runs brown (as on piste maps),
// dash and dot: the brown is the national routes' green with red-green colour blindness, and a plain dash is the accessible routes'
export const SPORT_LINES: SportLine[] = [
  { id: 'xcski', label: 'Cross-country ski trails', color: '#0a9d95', minzoom: 8 },
  { id: 'sledging', label: 'Sledge runs', color: '#8d4a1c', dash: [3.5, 1.25, 0.5, 1.25], minzoom: 8 },
]
const LINE_OVERLAYS: Overlay[] = SPORT_LINES.map((s) => ({ id: s.id, label: s.label, minzoom: s.minzoom, opacity: 1 }))

/** The sports' overlays, in the dock's order */
export const SPORT_OVERLAYS: Overlay[] = [CYCLING, MTB, SKATING, ...LINE_OVERLAYS]

const ATTRIBUTION = '© OpenStreetMap contributors'
const layerId = (kind: SportKind) => `sport-${kind}`

const PICKED = 'trail-picked'

export type TrailHooks = {
  trail: (id: string) => TrailRow | undefined // a listed trail's row
  onTrail: (id: string) => void // a click on a listed trail
}

export function addSports(ctx: LayerContext, hooks: TrailHooks) {
  const { map } = ctx
  // The picked trail: a white halo and a dark line over the ski trails and sledge runs
  map.addSource(PICKED, { type: 'geojson', data: EMPTY })
  addLayer(map, { id: `${PICKED}-casing`, type: 'line', source: PICKED, layout: ROUND,
    paint: { 'line-color': '#ffffff', 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 6, 14, 11] } })
  addLayer(map, { id: PICKED, type: 'line', source: PICKED, layout: ROUND,
    paint: { 'line-color': INK, 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 2.5, 14, 5] } })
  for (const sport of SPORT_LINES) {
    const id = layerId(sport.id)
    map.addSource(id, { type: 'geojson', data: EMPTY, attribution: ATTRIBUTION })
    addLayer(map, {
      id: `${id}-casing`,
      type: 'line',
      source: id,
      minzoom: sport.minzoom,
      layout: { ...HIDDEN, ...ROUND },
      paint: { 'line-color': '#ffffff', 'line-opacity': 0.85, 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 2.5, 14, 6] },
    })
    addLayer(map, {
      id,
      type: 'line',
      source: id,
      minzoom: sport.minzoom,
      layout: { ...HIDDEN, ...(sport.dash ? {} : ROUND) },
      paint: {
        'line-color': sport.color,
        'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1.2, 14, 3.5],
        ...(sport.dash ? { 'line-dasharray': sport.dash } : {}),
      },
    })
    // What the pointer hits: an invisible line much wider than the drawn one (1-3.5 px), wider still for a finger
    const hit = `${id}-hit`
    addLayer(map, {
      id: hit,
      type: 'line',
      source: id,
      minzoom: sport.minzoom,
      layout: { ...HIDDEN, ...ROUND },
      paint: { 'line-color': '#000', 'line-opacity': 0, 'line-width': isPhone() ? 32 : 20 },
    })
    // A stage, webcam, place... under the pointer wins: the trail's hit line reaches well beyond it
    const skip = (e: maplibregl.MapLayerMouseEvent) => ctx.busy() || !!stageAt(map, e.point) || ownFeatureAt(map, e.point)
    hoverTooltip(ctx, [hit], (f) => tooltip(sport, f.properties as LineProps, hooks), { skip })
    map.on('click', hit, (e) => {
      if (skip(e)) return
      const trail = nearestTrail(map, e, hooks)
      if (!trail) return
      ctx.popup.remove() // a tap shows the tooltip too: only the panel
      hooks.onTrail(trail)
    })
    // After the tooltip's handler, which leaves the cursor to us on a listed trail
    map.on('mousemove', hit, (e) => {
      if (!skip(e) && nearestTrail(map, e, hooks)) map.getCanvas().style.cursor = 'pointer'
    })
    map.on('mouseleave', hit, () => (map.getCanvas().style.cursor = ''))
  }
}

/**
 * The trails the filters keep (null: all) at full strength, the others faded; a line in no trail stays as it is, but
 * for a trail alone (hovered in the list), where it fades too
 */
export function fadeTrails(map: maplibregl.Map, kept: string[] | null, alone = false) {
  const opacity: ExpressionSpecification | number = kept
    ? ['case', ['!', ['has', 'trail']], alone ? 0.2 : 1, ['in', ['get', 'trail'], ['literal', kept]], 1, 0.2]
    : 1
  for (const sport of SPORT_LINES) {
    map.setPaintProperty(layerId(sport.id), 'line-opacity', opacity)
    map.setPaintProperty(`${layerId(sport.id)}-casing`, 'line-opacity', typeof opacity === 'number' ? 0.85 : ['*', 0.85, opacity])
  }
}

/** Outline the picked trail (or the one hovered in the list), or none */
export function pickTrail(map: maplibregl.Map, trail: Pick<TrailDetail, 'kind' | 'geometry'> | null) {
  setData(map, PICKED, trail ? { type: 'Feature', properties: {}, geometry: trail.geometry } : EMPTY)
  setTrailVehicles(map, trail)
}

export function setSports(map: maplibregl.Map, kind: SportKind, ways: SportCollection) {
  setData(map, layerId(kind), ways)
}

export function showSports(map: maplibregl.Map, kind: SportKind, visible: boolean) {
  show(map, `${layerId(kind)}-casing`, visible)
  show(map, layerId(kind), visible)
  show(map, `${layerId(kind)}-hit`, visible)
}

type LineProps = { name?: string; detail?: string; trail?: string }

/**
 * The listed trail whose line passes nearest the pointer, among the lines its hit line reaches: not just the one
 * drawn on top, which may be a way in no trail, or a trail beside the one aimed at where several run side by side
 */
function nearestTrail(map: maplibregl.Map, e: maplibregl.MapLayerMouseEvent, hooks: TrailHooks): string | null {
  let best: string | null = null
  let bestPx = Infinity
  for (const f of e.features ?? []) {
    const trail = (f.properties as LineProps).trail
    if (!trail || !hooks.trail(trail)) continue
    const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : []
    for (const line of lines) {
      let prev: maplibregl.Point | null = null
      for (const c of line) {
        const p = map.project(c as [number, number])
        const px = prev ? toSegment(e.point, prev, p) : e.point.dist(p)
        if (px < bestPx) {
          bestPx = px
          best = trail
        }
        prev = p
      }
    }
  }
  return best
}

/** Distance in pixels from `p` to the segment a-b */
function toSegment(p: maplibregl.Point, a: maplibregl.Point, b: maplibregl.Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len2 = dx * dx + dy * dy
  const t = len2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2)) : 0
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

/** None on a listed trail (a click opens its panel); else the way's name (a ski trail's is often the road's it runs
 *  on), what it is and its grading */
function tooltip(sport: SportLine, { name, detail, trail }: LineProps, hooks: TrailHooks): HTMLElement | null {
  if (trail && hooks.trail(trail)) return null
  const what = sport.label.replace(/s$/, '') // "Sledge run"
  const lines = [name ? what : null, detail ?? null].filter((l): l is string => !!l)
  return tip(name ?? what, ...lines)
}
