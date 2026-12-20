// Snow depth: measured at MeteoSwiss's stations, and the ICON-CH1 model's (data_providers/meteoswiss/snow.ts).
// The stations: a dot per station, coloured by the depth, with the depth in cm on it; dots without snow small and
// grey. Over everything, the weather symbols included: those give way where they would cover a dot. On hover the
// station, its height and when it measured. The model: a wash of the same colours over the map, for the day chosen
// above the map (today or tomorrow), under the trails; one image over its box (its rows are even in Mercator y).

import type * as maplibregl from 'maplibre-gl'
import { fetchSnowGrid, snowWhen, type SnowCollection, type SnowDay, type SnowGrid, type SnowIndex, type SnowProperties } from '../data_providers/meteoswiss/api'
import { EMPTY, HIDDEN, INK, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { stageAt } from './stages'
import { SWISS_BOUNDS } from '../basemap/basemaps'
import { addLayer } from '../ui/map/layerOrder'
import { provideImage } from './lazyImages'

export const SNOW: Overlay = { id: 'snow', label: 'Snow depth', minzoom: 0, opacity: 1 }

const SOURCE = 'snow'
const DOTS = 'snow'
const RASTER = 'snow-raster'
const RASTER_ALPHA = 0.55
const ATTRIBUTION = 'Snow depth: MeteoSwiss, SLF'

/** The depth classes, from (cm) and colour: pale to deep blue, then dark violet for a lot, each darker than the one
 *  before (the deeper, the darker) */
export const SNOW_CLASSES = [
  [0, '#b9bec6'],
  [1, '#cfe9f7'],
  [10, '#8fcbee'],
  [30, '#4a9de0'],
  [60, '#2c62b8'],
  [100, '#45349a'],
  [200, '#3b1a5c'],
] as const

/** The colour of a depth (cm) */
export function snowColor(cm: number): string {
  let color: string = SNOW_CLASSES[0][1]
  for (const [from, c] of SNOW_CLASSES) if (cm >= from) color = c
  return color
}

const depth: maplibregl.ExpressionSpecification = ['get', 'depth_cm']
const image = (i: number) => `snow-${i}`

export function addSnow(ctx: LayerContext) {
  const { map } = ctx
  SNOW_CLASSES.forEach(([, color], i) => provideImage(map, image(i), () => dotImage(color, i === 0 ? 4 : 10), { pixelRatio: 2 }))
  map.addSource(SOURCE, { type: 'geojson', data: EMPTY, attribution: ATTRIBUTION })
  map.addSource(RASTER, { type: 'image', url: blankImage(), coordinates: SWISS_CORNERS })
  addLayer(map, { id: RASTER, type: 'raster', source: RASTER, layout: HIDDEN, paint: { 'raster-opacity': 1, 'raster-fade-duration': 0 } })
  addLayer(map, {
    id: DOTS,
    type: 'symbol',
    source: SOURCE,
    layout: {
      ...HIDDEN,
      'icon-image': ['step', depth, image(0), ...SNOW_CLASSES.slice(1).flatMap(([from], i) => [from, image(i + 1)])] as maplibregl.ExpressionSpecification,
      'icon-size': ['interpolate', ['linear'], ['zoom'], 7, 0.85, 11, 1.1],
      'text-field': ['case', ['>', depth, 0], ['to-string', depth], ''],
      'text-font': ['Frutiger Neue Condensed Bold'],
      'text-size': ['interpolate', ['linear'], ['zoom'], 7, 13, 11, 14], // 10 pt at least on screen
      // every dot is drawn, with its number (as the dots overlap, so do they), the deeper snow on top; what is
      // placed after them (the weather symbols, the base map's labels) gives way
      'icon-allow-overlap': true,
      'text-allow-overlap': true,
      'symbol-sort-key': depth, // higher keys drawn over lower ones
    },
    paint: { 'text-color': ['step', depth, INK, 30, '#ffffff'] },
  })
  const skip = (e: maplibregl.MapLayerMouseEvent) => !!stageAt(map, e.point)
  hoverTooltip(ctx, [DOTS], (f) => tooltip(f.properties as SnowProperties), { skip })
}

export function setSnow(map: maplibregl.Map, snow: SnowCollection) {
  setData(map, SOURCE, snow)
}

export function showSnow(map: maplibregl.Map, visible: boolean) {
  show(map, DOTS, visible)
}

/** The model's snow depth for a day (none: hidden). Returns the undo of a pending load. */
export function setSnowRaster(map: maplibregl.Map, index: SnowIndex | null, day: SnowDay | null, visible: boolean): (() => void) | undefined {
  if (!visible || !index || !day) {
    show(map, RASTER, false)
    return
  }
  let gone = false
  fetchSnowGrid(index, day)
    .then((grid) => {
      if (gone) return
      const { west, south, east, north } = grid.box
      map.getSource<maplibregl.ImageSource>(RASTER)?.updateImage({
        url: snowImage(grid),
        coordinates: [[west, north], [east, north], [east, south], [west, south]],
      })
      show(map, RASTER, true)
    })
    .catch(() => show(map, RASTER, false)) // no model snow: the stations still show
  return () => {
    gone = true
  }
}

/** A grid's colours (an RGBA pixel per cell, transparent under 1 cm), as RGBA bytes */
export function snowPixels(grid: SnowGrid): Uint8ClampedArray<ArrayBuffer> {
  const out = new Uint8ClampedArray(grid.values.length * 4)
  const rgba = SNOW_CLASSES.map(([, c]) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)))
  grid.values.forEach((v, i) => {
    const cm = v * grid.step_cm
    if (cm < 1) return
    let k = 1
    while (k + 1 < SNOW_CLASSES.length && cm >= SNOW_CLASSES[k + 1][0]) k++
    out.set([...rgba[k], Math.round(255 * RASTER_ALPHA)], i * 4)
  })
  return out
}

function snowImage(grid: SnowGrid): string {
  const canvas = document.createElement('canvas')
  canvas.width = grid.box.width
  canvas.height = grid.box.height
  canvas.getContext('2d')!.putImageData(new ImageData(snowPixels(grid), grid.box.width), 0, 0)
  return canvas.toDataURL('image/png')
}

const SWISS_CORNERS: [[number, number], [number, number], [number, number], [number, number]] = [
  [SWISS_BOUNDS[0], SWISS_BOUNDS[3]],
  [SWISS_BOUNDS[2], SWISS_BOUNDS[3]],
  [SWISS_BOUNDS[2], SWISS_BOUNDS[1]],
  [SWISS_BOUNDS[0], SWISS_BOUNDS[1]],
]

function blankImage(): string {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1
  return canvas.toDataURL('image/png')
}

/** A dot of a colour with a white ring, radius r px (drawn at twice the size) */
function dotImage(color: string, r: number): ImageData {
  const size = (r + 2) * 4
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(size / 2, size / 2, r * 2 + 3, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = color
  c.beginPath()
  c.arc(size / 2, size / 2, r * 2, 0, Math.PI * 2)
  c.fill()
  return c.getImageData(0, 0, size, size)
}

function tooltip(p: SnowProperties): HTMLElement {
  const height = p.height_m != null ? ` · ${p.height_m.toLocaleString('de-CH')} m` : ''
  return tip(`${p.name}${height}`, p.depth_cm > 0 ? `${p.depth_cm} cm of snow` : 'No snow', snowWhen(p))
}
