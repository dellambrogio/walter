// Lifts (swissTLM3D): cable cars, gondolas, chairlifts (dashed) and a dot per station, under the stages.
// In 2D the lines are draped on the map; in 3D deck.gl hangs the cables in the air at their real height.

import { MapboxOverlay } from '@deck.gl/mapbox'
import { PathLayer } from '@deck.gl/layers'
import type maplibregl from 'maplibre-gl'
import type { ExpressionSpecification } from 'maplibre-gl'
import type { LiftCollection, LiftFeature, LiftKind, LiftProperties } from '../data_providers/swisstopo/api'
import { TERRAIN } from '../basemap/basemaps'
import { EMPTY, HIDDEN, ROUND, hoverTooltip, setData, show, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { STAGES_BOTTOM, stageAt } from './stages'

export const LIFTS: Overlay = { id: 'lifts', label: 'Lifts', minzoom: 0, opacity: 1 }

export const LIFT_COLOR = '#0b0b0b' // black like the cableways on swisstopo maps, with a white casing
const SOURCE = 'lifts'
const STATIONS = 'lift-stations'
const LINES = ['lifts-casing', 'lifts'] // 2D only: in 3D deck.gl draws the cables

export function addLifts(ctx: LayerContext) {
  const { map } = ctx
  map.addSource(SOURCE, { type: 'geojson', data: EMPTY })
  map.addSource(STATIONS, { type: 'geojson', data: EMPTY })
  const line = { type: 'line' as const, source: SOURCE, layout: { ...HIDDEN, ...ROUND } }
  const width = (low: number, high: number): ExpressionSpecification => ['interpolate', ['linear'], ['zoom'], 9, low, 14, high]
  const layers: maplibregl.AddLayerObject[] = [
    { ...line, id: 'lifts-casing', paint: { 'line-color': '#ffffff', 'line-width': width(2.5, 5), 'line-opacity': 0.85 } },
    {
      ...line,
      id: 'lifts',
      layout: { ...HIDDEN, 'line-cap': 'butt' },
      paint: {
        'line-color': LIFT_COLOR,
        'line-width': width(1, 2.5),
        'line-dasharray': ['case', ['==', ['get', 'kind'], 'chairlift'], ['literal', [2, 1]], ['literal', [1, 0]]],
      },
    },
    { ...line, id: 'lifts-hit', paint: { 'line-color': '#000', 'line-opacity': 0, 'line-width': 12 } },
    {
      id: STATIONS,
      type: 'circle',
      source: STATIONS,
      minzoom: 10,
      layout: HIDDEN,
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 2, 14, 4],
        'circle-color': '#ffffff',
        'circle-stroke-color': LIFT_COLOR,
        'circle-stroke-width': 1.5,
      },
    },
  ]
  layers.forEach((layer) => map.addLayer(layer, STAGES_BOTTOM))
  hoverTooltip(ctx, ['lifts-hit', STATIONS], (f) => liftTooltip(f.properties as LiftProperties), {
    skip: (e) => !!stageAt(map, e.point),
  })
}

export function setLifts(map: maplibregl.Map, lifts: LiftCollection) {
  setData(map, SOURCE, lifts)
  setData(map, STATIONS, liftStations(lifts))
}

/** Shows or hides the lifts; in 3D adds the hanging cables, and returns their undo */
export function showLifts(map: maplibregl.Map, visible: boolean, terrain: boolean, lifts: LiftCollection | null) {
  for (const id of LINES) show(map, id, visible && !terrain)
  // The hit line stays in 3D too, draped under the cable: one tooltip for both (see liftOverlay)
  show(map, 'lifts-hit', visible)
  show(map, STATIONS, visible)
  if (!visible || !terrain || !lifts) return
  const overlay = liftOverlay(lifts, TERRAIN.exaggeration)
  map.addControl(overlay)
  return () => {
    if (map.getStyle()) map.removeControl(overlay)
  }
}
const KIND: Record<LiftKind, string> = { cable_car: 'Cable car', gondola: 'Gondola', chairlift: 'Chairlift', lift: 'Lift' }

/** The stations (both ends of every lift) as points, for dots on the map; vertical lifts are only a dot. */
function liftStations(lifts: LiftCollection) {
  return {
    type: 'FeatureCollection' as const,
    features: lifts.features.flatMap((f) => {
      const coords = f.geometry.coordinates
      return [coords[0], coords[coords.length - 1]].map(([lon, lat]) => ({
        type: 'Feature' as const,
        geometry: { type: 'Point' as const, coordinates: [lon, lat] },
        properties: f.properties,
      }))
    }),
  }
}

const m = (v: number) => `${v.toLocaleString('de-CH')} m`

function liftTooltip(p: LiftProperties): HTMLElement {
  const root = document.createElement('div')
  const title = document.createElement('strong')
  title.textContent = p.name ? `${KIND[p.kind]} · ${p.name}` : KIND[p.kind]
  const stats = document.createElement('div')
  stats.className = 'muted'
  const parts = [`${m(p.bottom_m)} → ${m(p.top_m)}`]
  if (p.length_m >= 50) parts.push(p.length_m >= 1000 ? `${(p.length_m / 1000).toFixed(1)} km` : m(p.length_m))
  stats.textContent = parts.join(' · ')
  root.append(title, stats)
  return root
}

/**
 * 3D: the cables at their real height (scaled like the terrain, so they stay above it), drawn by deck.gl
 * inside the map's own rendering, so mountains in front hide them. MapLibre can only drape lines.
 * Not pickable: hover uses MapLibre's hit line draped under the cable (above), so 2D and 3D share one
 * tooltip. The cable is 10-50 m above the ground at stations and pylons, a few pixels at hiking zooms.
 */
function liftOverlay(lifts: LiftCollection, exaggeration: number): MapboxOverlay {
  const path = (f: LiftFeature) =>
    f.geometry.coordinates.map(([lon, lat, z]): [number, number, number] => [lon, lat, z * exaggeration])
  const common = { data: lifts.features, getPath: path, widthUnits: 'pixels' as const, billboard: true, capRounded: true }
  return new MapboxOverlay({
    interleaved: true,
    layers: [
      // The casing writes no depth, so the black line on top isn't hidden by it
      new PathLayer<LiftFeature>({
        ...common,
        id: 'lifts-3d-casing',
        getColor: [255, 255, 255, 220],
        getWidth: 5,
        parameters: { depthWriteEnabled: false },
      }),
      new PathLayer<LiftFeature>({
        ...common,
        id: 'lifts-3d',
        getColor: [11, 11, 11],
        getWidth: 2.5,
      }),
    ],
  })
}
