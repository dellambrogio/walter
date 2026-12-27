// Wind: MeteoSwiss's ICON-CH1 and ICON-CH2 forecast of the mean wind and the peak gusts at 10 m (data_providers/meteoswiss/wind.ts),
// for the hiking day's hour. The gusts as a wash of colours over the map, in bands (one image over the grid's box, as
// the snow's), and the mean wind as arrows the way it blows, longer the stronger it is, ~60 px apart at any zoom:
// made for the view from the grid each time the map stops moving. On hover an arrow's wind and gusts.

import type * as maplibregl from 'maplibre-gl'
import { compass, windAt } from '../data_providers/meteoswiss/api'
import type { WindGrid } from '../data_providers/meteoswiss/types'
import { EMPTY, HIDDEN, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { addLayer } from '../ui/map/layerOrder'
import { provideImage } from './lazyImages'

export const WIND: Overlay = { id: 'wind', label: 'Wind', minzoom: 0, opacity: 1 }

const RASTER = 'wind-raster'
const ARROWS = 'wind-arrows'
const ARROW = 'wind-arrow'
const ATTRIBUTION = 'Wind: MeteoSwiss'
const RASTER_ALPHA = 0.5
/** Arrows this far apart on the screen, px */
export const ARROW_SPACING = 60

/** The gust bands, from (km/h), colour and name: under 20 left clear, then one green-blue, the stronger the darker:
 *  yellow to red is the avalanche danger's, which is on the map on the same days (signs.test.ts) */
export const GUST_BANDS = [
  [0, null, 'under 20'],
  [20, '#b9e3d6', '20-40'],
  [40, '#63b8a5', '40-60'],
  [60, '#1f8074', '60-80'],
  [80, '#0b4a46', '80+'],
] as const

/** The band (index in GUST_BANDS) of a gust, km/h */
export function gustBand(kmh: number): number {
  let band = 0
  GUST_BANDS.forEach(([from], i) => kmh >= from && (band = i))
  return band
}

/** The gusts' colours as RGBA bytes, a pixel per cell (clear under 20 km/h) */
export function gustPixels(grid: WindGrid): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(grid.gust.length * 4)
  const rgba = GUST_BANDS.map(([, c]) => (c ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : null))
  grid.gust.forEach((g, i) => {
    const c = rgba[gustBand(g)]
    if (c) out.set([...c, Math.round(255 * RASTER_ALPHA)], i * 4)
  })
  return out
}

type State = { grid: WindGrid | null; visible: boolean }
const states = new WeakMap<maplibregl.Map, State>()

export function addWind(ctx: LayerContext) {
  const { map } = ctx
  const state: State = { grid: null, visible: false }
  states.set(map, state)
  provideImage(map, ARROW, arrowImage, { pixelRatio: 2 })
  map.addSource(RASTER, { type: 'image', url: blankImage(), coordinates: [[0, 1], [1, 1], [1, 0], [0, 0]] })
  addLayer(map, { id: RASTER, type: 'raster', source: RASTER, layout: HIDDEN, paint: { 'raster-opacity': ['interpolate', ['linear'], ['zoom'], 9, 1, 13, 0.6], 'raster-fade-duration': 0 } })
  map.addSource(ARROWS, { type: 'geojson', data: EMPTY, attribution: ATTRIBUTION })
  const speed: maplibregl.ExpressionSpecification = ['get', 'speed']
  addLayer(map, {
    id: ARROWS,
    type: 'symbol',
    source: ARROWS,
    layout: {
      ...HIDDEN,
      'icon-image': ARROW,
      'icon-rotate': ['+', ['get', 'from'], 180], // the way it blows
      'icon-rotation-alignment': 'map',
      'icon-pitch-alignment': 'map',
      'icon-size': ['interpolate', ['linear'], speed, 0, 0.35, 10, 0.6, 30, 0.95, 60, 1.35],
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
    paint: { 'icon-opacity': ['interpolate', ['linear'], speed, 0, 0.45, 5, 0.9] },
  })
  map.on('moveend', () => state.visible && arrows(map, state))
  hoverTooltip(ctx, [ARROWS], (f) => {
    const p = f.properties as { speed: number; from: number; gust: number }
    return tip(`Wind ${p.speed} km/h from ${compass(p.from)}`, `Gusts up to ${p.gust} km/h`, 'MeteoSwiss forecast, 10 m above the ground')
  })
}

/** The hour's wind (null: none), shown or not */
export function setWind(map: maplibregl.Map, grid: WindGrid | null, visible: boolean) {
  const state = states.get(map)
  if (!state) return
  state.grid = grid
  state.visible = visible && !!grid
  show(map, RASTER, state.visible)
  show(map, ARROWS, state.visible)
  if (!state.visible || !grid) {
    setData(map, ARROWS, EMPTY)
    return
  }
  const { west, south, east, north } = grid.box
  map.getSource<maplibregl.ImageSource>(RASTER)?.updateImage({
    url: gustImage(grid),
    coordinates: [[west, north], [east, north], [east, south], [west, south]],
  })
  arrows(map, state)
  map.once('idle', () => state.visible && arrows(map, state)) // the map may not be in place yet (first load)
}

/** The arrows for the view: one every ARROW_SPACING px on the screen, where the grid has wind */
function arrows(map: maplibregl.Map, { grid }: State) {
  if (!grid) return
  const { clientWidth: w, clientHeight: h } = map.getCanvas()
  const features: GeoJSON.Feature<GeoJSON.Point>[] = []
  for (let y = ARROW_SPACING / 2; y < h; y += ARROW_SPACING) {
    for (let x = ARROW_SPACING / 2; x < w; x += ARROW_SPACING) {
      const { lng, lat } = map.unproject([x, y])
      const at = windAt(grid, lng, lat)
      if (!at) continue
      features.push({ type: 'Feature', geometry: { type: 'Point', coordinates: [lng, lat] }, properties: { ...at, from: Math.round(at.from) } })
    }
  }
  setData(map, ARROWS, { type: 'FeatureCollection', features })
}

function gustImage(grid: WindGrid): string {
  const canvas = document.createElement('canvas')
  canvas.width = grid.box.width
  canvas.height = grid.box.height
  canvas.getContext('2d')!.putImageData(new ImageData(gustPixels(grid), grid.box.width), 0, 0)
  return canvas.toDataURL('image/png')
}

function blankImage(): string {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  return canvas.toDataURL('image/png')
}

/** An arrow pointing up (north), dark with a white edge, 20 × 28 px (drawn at twice the size) */
export function arrowImage(): ImageData {
  const w = 40
  const h = 56
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')!
  c.beginPath()
  c.moveTo(w / 2, 4) // the tip
  c.lineTo(w - 6, 24)
  c.lineTo(w / 2 + 5, 21)
  c.lineTo(w / 2 + 5, h - 4)
  c.lineTo(w / 2 - 5, h - 4)
  c.lineTo(w / 2 - 5, 21)
  c.lineTo(6, 24)
  c.closePath()
  c.lineJoin = 'round'
  c.lineWidth = 5
  c.strokeStyle = '#ffffff'
  c.stroke()
  c.fillStyle = '#1d2a3a'
  c.fill()
  return c.getImageData(0, 0, w, h)
}
