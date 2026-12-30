// The other sports, each the overlay of its own activity (ui/activities), as lines of our own: SchweizMobil's cycling,
// mountain bike and skating routes, a click opening the route's panel, and the cross-country ski trails and sledge
// runs from OpenStreetMap (SchweizMobil's aren't open data), with their name and grading on hover.
// A line that's part of a listed trail (winter_trails.json) has no tooltip (its panel has the facts) and opens it on a
// click; the trails the filters leave out are faded, the picked one outlined.

import type * as maplibregl from 'maplibre-gl'
import type { ExpressionSpecification } from 'maplibre-gl'
import type { RideKind, SportCollection, SportKind, TrailDetail, TrailRow } from '../data_providers/openstreetmap/api'
import { EMPTY, HIDDEN, INK, ROUND, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { FAVOURITE_COLOR, ownFeatureAt, stageAt } from './stages'
import { addLayer } from '../ui/map/layerOrder'
import { isPhone } from '../ui/shared/platform'
import type { RiderKind } from '../animations/tripVehicles'
import { setTrailVehicles } from '../animations/vehicleAnimator'

const ASTRA = '© FEDRO / SchweizMobil'

/** ways: the stretches drawn apart (WAYS), those its data has */
export type SportLine = { id: SportKind; label: string; color: string; dash?: number[]; ways?: WayKind[]; minzoom: number; attribution: string }

export type WayKind = 'unpaved' | 'singletrail' | 'transport'
/** What a stretch of a SchweizMobil route is, when not paved: a dash each, as on SchweizMobil's own map */
export const WAYS: Record<WayKind, { label: string; dash: number[] }> = {
  unpaved: { label: 'Unpaved', dash: [2, 1.2] },
  singletrail: { label: 'Single trail', dash: [0.8, 0.8] },
  transport: { label: 'By bus, train or lift', dash: [0.6, 2.4] },
}

// Their own colours, apart from the stages' levels: ski trails turquoise (apart from the hiking greens and the picked trip's
// dark teal, #0f5257; blue vanished on the snow depth's blues), sledge runs brown (as on piste maps),
// dash and dot: the brown is the national routes' green with red-green colour blindness, and a plain dash is the accessible routes'
// SchweizMobil's routes the colours of its own map, the skating's violet a little bluer, away from My Hikes' magenta.
const OSM = '© OpenStreetMap contributors'
/** SchweizMobil's routes, the first drawn lowest */
export const ROUTE_LINES: SportLine[] = [
  { id: 'cycling', label: 'Cycling routes', color: '#0a78e6', ways: ['unpaved', 'transport'], minzoom: 7, attribution: ASTRA },
  { id: 'mtb', label: 'Mountain bike routes', color: '#cc6600', ways: ['unpaved', 'singletrail', 'transport'], minzoom: 7, attribution: ASTRA },
  { id: 'skating', label: 'Skating routes', color: '#8a1fe0', ways: ['unpaved'], minzoom: 7, attribution: ASTRA },
]
/** The ski trails and sledge runs: the lines with listed trails */
export const SNOW_LINES: SportLine[] = [
  { id: 'xcski', label: 'Cross-country ski trails', color: '#0a9d95', minzoom: 8, attribution: OSM },
  { id: 'sledging', label: 'Sledge runs', color: '#8d4a1c', dash: [3.5, 1.25, 0.5, 1.25], minzoom: 8, attribution: OSM },
]
export const SPORT_LINES: SportLine[] = [...ROUTE_LINES, ...SNOW_LINES]

/** The sports' overlays, in the dock's order */
export const SPORT_OVERLAYS: Overlay[] = SPORT_LINES.map((s) => ({ id: s.id, label: s.label, minzoom: s.minzoom, opacity: 1 }))

const layerId = (kind: SportKind) => `sport-${kind}`

const PICKED = 'trail-picked'
const FAVOURITES = 'ride-favourites'

export type TrailHooks = {
  trail: (id: string) => TrailRow | undefined // a listed trail's row
  onTrail: (id: string) => void // a click on a listed trail
  onRides: (rides: RideAt[], at: [lon: number, lat: number]) => void // a click on SchweizMobil's routes: those there, the one to open first, and where
}

/** One of SchweizMobil's routes on a line: its id, sport and number ("cycling.1"), and its number and name ("1 Rhone-Route") */
export type RideAt = { id: string; title: string }
export type RideLine = { type: 'MultiLineString'; coordinates: [lon: number, lat: number][][] }

export function addSports(ctx: LayerContext, hooks: TrailHooks) {
  const { map } = ctx
  // The picked trail or route: a white halo and a dark line over the sports' lines
  map.addSource(PICKED, { type: 'geojson', data: EMPTY })
  addLayer(map, { id: `${PICKED}-casing`, type: 'line', source: PICKED, layout: ROUND,
    paint: { 'line-color': '#ffffff', 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 6, 14, 11] } })
  addLayer(map, { id: PICKED, type: 'line', source: PICKED, layout: ROUND,
    paint: { 'line-color': INK, 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 2.5, 14, 5] } })
  // The favourites, as the hikes': a gold outline around the white casing
  map.addSource(FAVOURITES, { type: 'geojson', data: EMPTY })
  addLayer(map, { id: FAVOURITES, type: 'line', source: FAVOURITES, minzoom: 7, layout: ROUND, filter: ['in', ['get', 'kind'], ['literal', []]],
    paint: { 'line-color': FAVOURITE_COLOR, 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 6, 14, 10.5] } })
  // A stage, webcam, place... under the pointer wins: the trail's hit line reaches well beyond it
  const skip = (e: maplibregl.MapLayerMouseEvent) => ctx.busy() || !!stageAt(map, e.point) || ownFeatureAt(map, e.point)
  for (const sport of SPORT_LINES) {
    const id = layerId(sport.id)
    map.addSource(id, { type: 'geojson', data: EMPTY, attribution: sport.attribution })
    addLayer(map, {
      id: `${id}-casing`,
      type: 'line',
      source: id,
      minzoom: sport.minzoom,
      layout: { ...HIDDEN, ...ROUND },
      paint: { 'line-color': '#ffffff', 'line-opacity': 0.85, 'line-width': ['interpolate', ['linear'], ['zoom'], 8, 2.5, 14, 6] },
    })
    const line = (layer: string, dash?: number[], filter?: ExpressionSpecification) =>
      addLayer(map, {
        id: layer,
        type: 'line',
        source: id,
        minzoom: sport.minzoom,
        ...(filter ? { filter } : {}),
        layout: { ...HIDDEN, ...(dash ? {} : ROUND) },
        paint: {
          'line-color': sport.color,
          'line-width': ['interpolate', ['linear'], ['zoom'], 8, 1.2, 14, 3.5],
          ...(dash ? { 'line-dasharray': dash } : {}),
        },
      })
    line(id, sport.dash, sport.ways && ['!', ['any', ...sport.ways.map((w): ExpressionSpecification => ['has', w])]])
    for (const w of sport.ways ?? []) line(`${id}-${w}`, WAYS[w].dash, ['has', w])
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
    if (sport.ways) continue // SchweizMobil's routes: together, below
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
  // One click for the three: they share roads, where the line on top hides the others. No tooltip: the panel has it all
  const hits = ROUTE_LINES.map((s) => `${layerId(s.id)}-hit`)
  const ridesAt = (e: maplibregl.MapLayerMouseEvent) =>
    ridesNear(ROUTE_LINES.flatMap((sport) => {
      const near = nearest(map, e, (f) => f.layer.id === `${layerId(sport.id)}-hit`)
      return near ? [{ sport, px: near.px, props: near.feature.properties as LineProps }] : []
    }))
  map.on('click', hits, (e) => {
    if (skip(e)) return
    const rides = ridesAt(e)
    if (rides.length) hooks.onRides(rides, [e.lngLat.lng, e.lngLat.lat])
  })
  map.on('mousemove', hits, (e) => {
    if (!skip(e)) map.getCanvas().style.cursor = 'pointer'
  })
  map.on('mouseleave', hits, () => (map.getCanvas().style.cursor = ''))
}

/**
 * The trails the filters keep (null: all) at full strength, the others faded; a line in no trail stays as it is, but
 * for a trail alone (hovered in the list), where it fades too
 */
export function fadeTrails(map: maplibregl.Map, kept: string[] | null, alone = false) {
  const opacity: ExpressionSpecification | number = kept
    ? ['case', ['!', ['has', 'trail']], alone ? 0.2 : 1, ['in', ['get', 'trail'], ['literal', kept]], 1, 0.2]
    : 1
  for (const sport of SNOW_LINES) {
    map.setPaintProperty(layerId(sport.id), 'line-opacity', opacity)
    map.setPaintProperty(`${layerId(sport.id)}-casing`, 'line-opacity', typeof opacity === 'number' ? 0.85 : ['*', 0.85, opacity])
  }
}

/** SchweizMobil's route or stage open in its panel: its line (null: not in yet), and the stretches ridden, start to end */
export type OpenRide = { kind: RideKind; line: RideLine | null; ridden: [lon: number, lat: number][][] }
const RIDER = { cycling: 'cyclist', mtb: 'biker', skating: 'skater' } as const satisfies Record<RideKind, RiderKind>

/** Outline the picked trail (or the one hovered in the list), else the picked route of SchweizMobil's, or none; and who goes along it */
export function pickTrail(map: maplibregl.Map, trail: Pick<TrailDetail, 'kind' | 'geometry'> | null, ride: OpenRide | null) {
  const geometry = trail?.geometry ?? ride?.line
  setData(map, PICKED, geometry ? { type: 'Feature', properties: {}, geometry } : EMPTY)
  setTrailVehicles(map, trail, ride && { rider: RIDER[ride.kind], lines: ride.ridden })
}

/** A starred route or stage of SchweizMobil's, by its line */
export type FavouriteRide = { kind: RideKind; line: RideLine }

/** The starred ones' outline, of the sports shown */
export function setFavouriteRides(map: maplibregl.Map, rides: FavouriteRide[], shown: string[]) {
  setData(map, FAVOURITES, { type: 'FeatureCollection', features: rides.map(({ kind, line }) => ({ type: 'Feature', properties: { kind }, geometry: line })) })
  map.setFilter(FAVOURITES, ['in', ['get', 'kind'], ['literal', shown]])
}

export function setSports(map: maplibregl.Map, kind: SportKind, ways: SportCollection) {
  setData(map, layerId(kind), ways)
}

export function showSports(map: maplibregl.Map, kind: SportKind, visible: boolean) {
  show(map, `${layerId(kind)}-casing`, visible)
  show(map, layerId(kind), visible)
  for (const w of SPORT_LINES.find((s) => s.id === kind)?.ways ?? []) show(map, `${layerId(kind)}-${w}`, visible)
  show(map, `${layerId(kind)}-hit`, visible)
}

type LineProps = { name?: string; detail?: string; trail?: string; routes?: string }

/**
 * The listed trail whose line passes nearest the pointer, among the lines its hit line reaches: not just the one
 * drawn on top, which may be a way in no trail, or a trail beside the one aimed at where several run side by side
 */
function nearestTrail(map: maplibregl.Map, e: maplibregl.MapLayerMouseEvent, hooks: TrailHooks): string | null {
  const trailOf = (f: maplibregl.MapGeoJSONFeature) => (f.properties as LineProps).trail
  const near = nearest(map, e, (f) => !!hooks.trail(trailOf(f) ?? ''))
  return near ? (trailOf(near.feature) ?? null) : null
}

/** The line passing nearest the pointer and how far it is, among those its hit line reaches that `counts` keeps */
function nearest(map: maplibregl.Map, e: maplibregl.MapLayerMouseEvent, counts: (f: maplibregl.MapGeoJSONFeature) => boolean): { feature: maplibregl.MapGeoJSONFeature; px: number } | null {
  let best: maplibregl.MapGeoJSONFeature | null = null
  let bestPx = Infinity
  for (const f of e.features ?? []) {
    if (!counts(f)) continue
    const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : []
    for (const line of lines) {
      let prev: maplibregl.Point | null = null
      for (const c of line) {
        const p = map.project(c as [number, number])
        const px = prev ? toSegment(e.point, prev, p) : e.point.dist(p)
        if (px < bestPx) {
          bestPx = px
          best = f
        }
        prev = p
      }
    }
  }
  return best && { feature: best, px: bestPx }
}

/** Distance in pixels from `p` to the segment a-b */
function toSegment(p: maplibregl.Point, a: maplibregl.Point, b: maplibregl.Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const len2 = dx * dx + dy * dy
  const t = len2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / len2)) : 0
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

const SAME_ROAD_PX = 3 // two sports' lines closer than this are on the same road

/** SchweizMobil's routes at a click: every one of the nearest line, and of the other sports' lines on the same road, the line
 *  drawn on top first (the one seen), each line's from national to local */
export function ridesNear(near: { sport: Pick<SportLine, 'id'>; px: number; props: LineProps }[]): RideAt[] {
  const closest = Math.min(...near.map((n) => n.px))
  return near
    .filter((n) => n.props.routes && n.px <= closest + SAME_ROAD_PX)
    .reverse()
    .flatMap(({ sport, props }) => props.routes!.split('\n').map((title) => ({ id: `${sport.id}.${title.split(' ')[0]}`, title })))
}

/** A route's whole line, from the stretches it's on; null while its sport's lines aren't in */
export function rideLine(id: string, sports: Partial<Record<SportKind, SportCollection>>): RideLine | null {
  const [kind, number] = id.split('.')
  const on = sports[kind as SportKind]?.features.filter((f) => f.properties.routes?.split('\n').some((r) => r.split(' ')[0] === number))
  if (!on?.length) return null
  return { type: 'MultiLineString', coordinates: on.flatMap((f) => (f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates)) }
}

/** None on a listed trail (a click opens its panel); else the way's name (a ski trail's is often the road's it runs
 *  on), what it is and its grading */
function tooltip(sport: SportLine, { name, detail, trail }: LineProps, hooks: TrailHooks): HTMLElement | null {
  if (trail && hooks.trail(trail)) return null
  const what = sport.label.replace(/s$/, '') // "Sledge run"
  const lines = [name ? what : null, detail ?? null].filter((l): l is string => !!l)
  return tip(name ?? what, ...lines)
}
