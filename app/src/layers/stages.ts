// The SchweizMobil stages: always on, coloured by level (national, regional, local; accessible dashed; the
// snowshoe trails old rose, winter hiking a lighter pink, dashed),
// the selected stage outlined and its whole route as a soft halo; the favourites (starred in their panel) with a gold
// outline. Hover shows a tooltip, click selects. From zoom 10, each route's number in a box of its level's colour along
// its stages, as on SchweizMobil's map (the summer routes' number is their nr; a winter trail's comes from routes.json).

import * as maplibregl from 'maplibre-gl'
import { type ExpressionSpecification, type MapGeoJSONFeature, type PointLike } from 'maplibre-gl'
import { PMTiles, Protocol } from 'pmtiles'
import { formatHours } from '../ui/shared/format'
import { STAGE_TILES, StageTileSource, type StageDetail } from '../data_providers/swissmobility/api'
import { sliceAlong, toWgs84 } from '../data_providers/swisstopo/geo'
import { DASHED, LEVELS, WINTER } from '../ui/shared/levels'
import { INK, ROUND, resetCursor, sheetTookTap, tip, alive, type LayerContext } from './common'
import { addLayer } from '../ui/map/layerOrder'
import { setStageVehicles } from '../animations/vehicleAnimator'
import { drawImage, provideImage } from './lazyImages'

// The stage lines are one PMTiles file in the static bundle, read in parts with HTTP range requests
const protocol = new Protocol()
maplibregl.addProtocol('pmtiles', protocol.tile)

const SOURCE = 'stages'
const SOURCE_LAYER = 'sm_stage' // table name, kept as the layer name by martin-cp
/** The lowest stage layer: the other overlays go under it, so the stages stay clickable */
export const STAGES_BOTTOM = 'route-halo'
/** My Hikes' hit layer (myHikes.ts): its lines lie above the stages and win a click or a hover */
export const MY_HIKES_HIT = 'my-hikes-hit'
const HIT = 'stages-hit'
const isDashed: ExpressionSpecification = ['in', ['get', 'level'], ['literal', DASHED]]
const solid: ExpressionSpecification = ['!', isDashed]

/** The route number on the light boxes, where white wouldn't read: dark green on local's, dark rose on winter hiking's */
const LOCAL_NUMBER = '#0b3d20'
const WINTER_NUMBER = '#5a1f33'
const levelColor: ExpressionSpecification = [
  'match',
  ['get', 'level'],
  ...LEVELS.flatMap((l) => [l.id, l.color]),
  '#888',
] as unknown as ExpressionSpecification
// Higher levels draw on top where routes share a trail
const sortKey: ExpressionSpecification = ['match', ['get', 'level'], 'national', 3, 'regional', 2, 1]
// Hovered on the map, or highlighted from the results list
const hovered: ExpressionSpecification = [
  'any',
  ['boolean', ['feature-state', 'hover'], false],
  ['boolean', ['feature-state', 'highlight'], false],
]
// Line width by zoom and level, plus `hoverBoost` px while hovered. MapLibre allows one zoom
// interpolate per expression, so the hover case lives inside the stops.
const width = (low: number, high: number, hoverBoost = 0): ExpressionSpecification => {
  const stop = (w: number): ExpressionSpecification => [
    '+',
    ['match', ['get', 'level'], 'national', w + 1, 'regional', w + 0.5, w],
    ['case', hovered, hoverBoost, 0],
  ]
  return ['interpolate', ['linear'], ['zoom'], 7, stop(low), 13, stop(high)]
}

/** The gold of the favourites' outline and stars */
export const FAVOURITE_COLOR = '#f2b705'
const FAVOURITES = 'favourite-casing'

export function addStages(ctx: LayerContext, events: { onSelect: (id: string | null) => void; isFavourite: (id: string) => boolean; isDone: (id: string) => boolean }) {
  const { map, popup, busy } = ctx
  const tiles = new URL(STAGE_TILES, window.location.href).href
  if (!protocol.get(tiles)) protocol.add(new PMTiles(new StageTileSource(tiles)))
  map.addSource(SOURCE, {
    type: 'vector',
    url: `pmtiles://${tiles}`,
    promoteId: { [SOURCE_LAYER]: 'id' },
    attribution: '© FEDRO / SchweizMobil',
  })
  const line = { type: 'line' as const, source: SOURCE, 'source-layer': SOURCE_LAYER }
  // Round joins only from zoom 10: below it the view holds the whole network (~300 000 points), and a round join's
  // triangle fan at each one made the GPU the limit (24 fps panning at zoom 7, 60 with miter); at that width no one
  // sees the difference
  const joins: ExpressionSpecification = ['step', ['zoom'], 'miter', 10, 'round']
  const round = { ...ROUND, 'line-join': joins, 'line-sort-key': sortKey }
  const layers: maplibregl.AddLayerObject[] = [
    // Whole route of the selected stage, as a soft halo
    {
      ...line,
      id: STAGES_BOTTOM,
      filter: ['==', ['get', 'route_nr'], ''],
      layout: round,
      paint: { 'line-color': levelColor, 'line-opacity': 0.3, 'line-width': width(8, 12) },
    },
    // The favourites: a gold outline around the white casing
    {
      ...line,
      id: FAVOURITES,
      filter: ['in', ['get', 'id'], ['literal', []]],
      layout: round,
      paint: { 'line-color': FAVOURITE_COLOR, 'line-width': width(6, 9.5, 2) },
    },
    {
      ...line,
      id: 'stages-casing',
      filter: solid,
      layout: round,
      paint: { 'line-color': '#ffffff', 'line-opacity': 0.9, 'line-width': width(3.5, 6, 2) },
    },
    {
      ...line,
      id: 'stages',
      filter: solid,
      layout: round,
      paint: { 'line-color': levelColor, 'line-width': width(1.5, 4, 2) },
    },
    {
      ...line,
      id: 'stages-dashed',
      filter: isDashed,
      // as wide as the solid ones: the dash tells the kind (accessible, winter), a thinner line would read as less
      paint: { 'line-color': levelColor, 'line-width': width(1.5, 4, 2), 'line-dasharray': [2, 1.5] },
    },
    {
      ...line,
      id: 'selected-casing',
      filter: ['==', ['get', 'id'], ''],
      layout: round,
      paint: { 'line-color': INK, 'line-width': width(6, 9) },
    },
    {
      ...line,
      id: 'selected',
      filter: ['==', ['get', 'id'], ''],
      layout: round,
      paint: { 'line-color': levelColor, 'line-width': width(3.5, 6) },
    },
    // Invisible, wider than the lines: the hit target for hover and click
    { ...line, id: HIT, layout: round, paint: { 'line-color': '#000', 'line-opacity': 0, 'line-width': 14 } },
    // The route numbers: white on a box of the level's colour (dark on local's light green and winter hiking's light pink), upright, every so often along the line
    {
      type: 'symbol',
      source: SOURCE,
      'source-layer': SOURCE_LAYER,
      id: NUMBERS,
      minzoom: 10,
      layout: {
        'symbol-placement': 'line',
        // further apart with every zoom from 16: in 3D the mountains' ground is nearer the camera than sea level, so
        // its tiles are laid out a zoom or two deeper than the view and the numbers came that much closer on screen
        'symbol-spacing': ['interpolate', ['exponential', 1.5], ['zoom'], 16, 360, 20, 1823],
        'symbol-sort-key': ['-', 0, sortKey],
        ...numberLayout({}),
        'text-font': ['Frutiger Neue Condensed Bold'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 10, 13, 14, 16],
        'text-rotation-alignment': 'viewport',
        'text-pitch-alignment': 'viewport',
        'text-padding': 6,
        // no limit: MapLibre adds up every bend within the box's length, so at zoom 10-11 a winding trail passes 180°
        // and lost its number; the box is upright, not bent along the line, so the bends don't matter
        'text-max-angle': 100000,
        'icon-text-fit': 'both',
        'icon-text-fit-padding': [2, 4, 2, 4],
        'icon-rotation-alignment': 'viewport',
        'icon-pitch-alignment': 'viewport',
      },
      paint: { 'text-color': ['match', ['get', 'level'], 'local', LOCAL_NUMBER, 'winter', WINTER_NUMBER, '#ffffff'] },
    },
  ]
  // one box per level's colour, stretched in its middle only, so the corners stay round
  // drawn now, not when first missing: a tile laid out before its box is there keeps box-less numbers
  for (const level of LEVELS) {
    provideImage(map, `${NUMBER_BOX}-${level.id}`, () => numberBox(level.color), { pixelRatio: 2, stretchX: [[8, 16]], stretchY: [[8, 16]], content: [6, 6, 18, 18] })
    drawImage(map, `${NUMBER_BOX}-${level.id}`)
  }
  layers.forEach((layer) => addLayer(map, layer))
  map.addSource(LEGS, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
  addLayer(map, { id: LEGS, type: 'line', source: LEGS, layout: { 'line-cap': 'butt' }, paint: { 'line-color': '#fff', 'line-width': width(1.5, 3), 'line-dasharray': [1.5, 1.5] } })

  // Hover: highlight + tooltip (route, from → to, distance, time)
  let hoverId: string | null = null
  const setHover = (id: string | null) => {
    if (hoverId) map.setFeatureState({ source: SOURCE, sourceLayer: SOURCE_LAYER, id: hoverId }, { hover: false })
    hoverId = id
    if (id) map.setFeatureState({ source: SOURCE, sourceLayer: SOURCE_LAYER, id }, { hover: true })
  }
  map.on('mousemove', HIT, (e) => {
    if (busy()) return // drawing or the Panorama: no stage tooltips in the way
    // Touch: a tap is a mousemove too, but the tooltip would stay stuck over the map; the tapped stage's panel says it all
    if (!matchMedia('(hover: hover)').matches) return
    const feature = topFeature(e.features)
    if (!feature || myHikeAt(map, e.point) || iconAt(map, e.point)) return setHover(null) // one of My Hikes or an icon is on top: its tooltip shows
    map.getCanvas().style.cursor = 'pointer'
    setHover(String(feature.id))
    popup.setLngLat(e.lngLat).setDOMContent(tooltip(feature.properties, events.isFavourite(String(feature.id)), events.isDone(String(feature.id)))).addTo(map)
  })
  map.on('mouseleave', HIT, () => {
    resetCursor(ctx)
    setHover(null)
    popup.remove()
  })
  map.on('click', (e) => {
    if (busy() || myHikeAt(map, e.point) || iconAt(map, e.point)) return // one of My Hikes or an icon is on top: it opens itself
    const feature = stageAt(map, e.point)
    if (!feature && (ownFeatureAt(map, e.point) || sportTrailAt(map, e.point))) return // it opens itself
    if (!feature && sheetTookTap()) return // the tap lowered a phone's sheet to its card: the stage stays open
    if (feature) {
      // The panel opens and the map may move under a still mouse: no mouseleave would take the tooltip away
      setHover(null)
      popup.remove()
    }
    events.onSelect(feature ? String(feature.id) : null)
  })
}

const NUMBERS = 'route-numbers'
const NUMBER_BOX = 'route-number-box'

/** The number to show: the route nr in summer, a winter trail's own number (none for a cantonal one, or while the
 *  winter numbers aren't loaded) */
function routeNumber(winter: Record<string, string>): ExpressionSpecification {
  const own: ExpressionSpecification = Object.keys(winter).length
    ? (['match', ['get', 'route_nr'], ...Object.entries(winter).flat(), ''] as unknown as ExpressionSpecification)
    : ['literal', '']
  return ['case', ['in', ['get', 'level'], ['literal', WINTER]], own, ['to-string', ['get', 'route_nr']]]
}

/** The number and its box; no box where there is no number */
function numberLayout(winter: Record<string, string>) {
  const text = routeNumber(winter)
  return { 'text-field': text, 'icon-image': ['case', ['==', text, ''], '', ['concat', `${NUMBER_BOX}-`, ['get', 'level']]] as ExpressionSpecification }
}

/** The winter trails' numbers, once loaded */
export function setWinterNumbers(map: maplibregl.Map, winter: Record<string, string>) {
  const { 'text-field': text, 'icon-image': icon } = numberLayout(winter)
  map.setLayoutProperty(NUMBERS, 'text-field', text)
  map.setLayoutProperty(NUMBERS, 'icon-image', icon)
}

/** A rounded box of a level's colour with a white edge, for icon-text-fit */
function numberBox(color: string): ImageData {
  const size = 24
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.roundRect(0, 0, size, size, 7)
  c.fill()
  c.fillStyle = color
  c.beginPath()
  c.roundRect(2, 2, size - 4, size - 4, 5)
  c.fill()
  return c.getImageData(0, 0, size, size)
}

const ICONS = ['webcams', 'huts', 'carsharing', 'centres'] // and the places' (place-…)

/** Whether an icon that opens something on a click (a webcam, hut, car sharing station, centre or place) is under a
 *  point: drawn over the lines (ui/map/layerOrder.ts), it wins the hover and the click over a stage or one of My Hikes */
export function iconAt(map: maplibregl.Map, point: PointLike): boolean {
  const icons = ICONS.concat(map.getLayersOrder().filter((id) => id.startsWith('place-')))
    .filter((id) => map.getLayer(id) && map.getLayoutProperty(id, 'visibility') !== 'none')
  return icons.length > 0 && map.queryRenderedFeatures(point, { layers: icons }).length > 0
}

/** Whether one of our own features is under a point, which opens on a click (the icons also over a stage, iconAt): one of My Hikes
 *  opens it (myHikes.ts), a webcam its panel (webcams.ts), an SAC hut its website (sacHuts.ts), a car sharing
 *  station mobility.ch (carSharing.ts), a lift its website or timetable (lifts.ts), a place its panel (places.ts), a
 *  cross-country centre its panel (centres.ts) */
export function ownFeatureAt(map: maplibregl.Map, point: PointLike): boolean {
  const own = [MY_HIKES_HIT, 'webcams', 'huts', 'carsharing', 'lifts-hit', 'lift-stations', 'centres']
    .concat(map.getLayersOrder().filter((id) => id.startsWith('place-')))
    .filter((id) => map.getLayer(id) && map.getLayoutProperty(id, 'visibility') !== 'none')
  return own.length > 0 && map.queryRenderedFeatures(point, { layers: own }).length > 0
}

/** Whether a ski trail or sledge run's (wide) hit line is under a point, which opens that trail on a click (sports.ts) */
export function sportTrailAt(map: maplibregl.Map, point: PointLike): boolean {
  const layers = ['sport-xcski-hit', 'sport-sledging-hit'].filter((id) => map.getLayer(id) && map.getLayoutProperty(id, 'visibility') !== 'none')
  return layers.length > 0 && map.queryRenderedFeatures(point, { layers }).some((f) => !!f.properties.trail)
}

/** Whether one of My Hikes (shown) is under a point */
export const myHikeAt = (map: maplibregl.Map, point: PointLike) =>
  !!map.getLayer(MY_HIKES_HIT) &&
  map.getLayoutProperty(MY_HIKES_HIT, 'visibility') !== 'none' &&
  map.queryRenderedFeatures(point, { layers: [MY_HIKES_HIT] }).length > 0

/** The stage under a point, if any: other layers' tooltips give way to it */
export const stageAt = (map: maplibregl.Map, point: PointLike) => topFeature(map.queryRenderedFeatures(point, { layers: [HIT] }))

/** Which stages show (the route halo and the selected stage stay visible regardless), and which of them are favourites */
export function filterStages(map: maplibregl.Map, filter: ExpressionSpecification, favourites: ReadonlySet<string>) {
  map.setFilter(FAVOURITES, ['all', ['in', ['get', 'id'], ['literal', [...favourites]]], filter])
  map.setFilter('stages-casing', ['all', solid, filter])
  map.setFilter('stages', ['all', solid, filter])
  map.setFilter('stages-dashed', ['all', isDashed, filter])
  map.setFilter(HIT, filter)
  map.setFilter(NUMBERS, filter)
}

export function selectStage(map: maplibregl.Map, stageId: string | null, routeNr: string | null) {
  map.setFilter('selected-casing', ['==', ['get', 'id'], stageId ?? ''])
  map.setFilter('selected', ['==', ['get', 'id'], stageId ?? ''])
  map.setFilter(STAGES_BOTTOM, ['==', ['get', 'route_nr'], routeNr ?? ''])
}

const LEGS = 'selected-legs'

/** The selected stage's legs not walked (boat, cable car...): dashed white over its line, plus animated vehicles and hiker */
export function showLegs(map: maplibregl.Map, stage: StageDetail | null) {
  const total = stage ? (stage.profile.elevations.length - 1) * stage.profile.step_m : 0
  const nonWalked = (stage?.legs ?? []).map((leg) => ({
    type: 'Feature' as const,
    properties: { mode: leg.mode },
    geometry: { type: 'LineString' as const, coordinates: sliceAlong(stage!.line, leg.from_m / total, leg.to_m / total).map(toWgs84) },
  }))
  map.getSource<maplibregl.GeoJSONSource>(LEGS)?.setData({ type: 'FeatureCollection', features: nonWalked })
  setStageVehicles(map, stage ? [...nonWalked, ...walkedLegs(stage, total)] : [])
}

/** Walked stretches of a stage (complement of its non-walked legs) for the animated hiker */
function walkedLegs(stage: StageDetail, total: number): GeoJSON.Feature<GeoJSON.LineString, { mode: string }>[] {
  if (stage.line.length < 2) return []
  const gaps = (stage.legs ?? []).slice().sort((a, b) => a.from_m - b.from_m)
  if (!gaps.length || total <= 0) {
    return [{ type: 'Feature', properties: { mode: 'hiker' }, geometry: { type: 'LineString', coordinates: stage.line.map(toWgs84) } }]
  }
  const out: GeoJSON.Feature<GeoJSON.LineString, { mode: string }>[] = []
  let cursor = 0
  for (const leg of gaps) {
    if (leg.from_m - cursor > 10) {
      out.push({
        type: 'Feature',
        properties: { mode: 'hiker' },
        geometry: { type: 'LineString', coordinates: sliceAlong(stage.line, cursor / total, leg.from_m / total).map(toWgs84) },
      })
    }
    cursor = Math.max(cursor, leg.to_m)
  }
  if (total - cursor > 10) {
    out.push({
      type: 'Feature',
      properties: { mode: 'hiker' },
      geometry: { type: 'LineString', coordinates: sliceAlong(stage.line, cursor / total, 1).map(toWgs84) },
    })
  }
  return out
}

/** Highlight a stage (from the results list); returns the undo */
export function highlightStage(map: maplibregl.Map, id: string) {
  const target = { source: SOURCE, sourceLayer: SOURCE_LAYER, id }
  map.setFeatureState(target, { highlight: true })
  return () => {
    // The map may already be removed when the component unmounts
    if (alive(map)) map.setFeatureState(target, { highlight: false })
  }
}

/** Several stages can share a trail: prefer the highest level. */
function topFeature(features: MapGeoJSONFeature[] | undefined): MapGeoJSONFeature | undefined {
  const rank = { national: 0, regional: 1, local: 2, handicap: 3, snowshoe: 4, winter: 5 } as Record<string, number>
  return features?.slice().sort((a, b) => rank[a.properties.level] - rank[b.properties.level])[0]
}

function tooltip(p: Record<string, string | number>, favourite: boolean, done: boolean): HTMLElement {
  const title = `${favourite ? '★ ' : ''}${done ? '✓ ' : ''}${Number(p.nr) > 0 ? `${p.route_name} · stage ${p.nr}` : String(p.route_name)}`
  const stats = `${p.km} km · ${formatHours(Number(p.time_h))} · ↑${p.ascent} m ↓${p.descent} m`
  const winter = LEVELS.find((l) => l.id === p.level && WINTER.includes(l.id))
  return tip(title, ...(winter ? [`${winter.label} trail`] : []), `${p.from_name} → ${p.to_name}`, stats)
}
