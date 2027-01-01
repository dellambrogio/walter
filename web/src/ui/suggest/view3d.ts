// A hike's picture in 3D, for its card: a hidden map with the terrain flies to it and is photographed. One at a time (use3d.ts). On the base map its
// activity starts with: swisstopo's light map for a winter or ski trail, the aerial photos for the others.

import * as maplibregl from 'maplibre-gl'
import { BASE_MAPS, LIGHT_STYLE, SWISS_BOUNDS, TERRAIN } from '../../basemap/basemaps'
import { wayPoints, type StageWay } from '../../data_providers/ways'
import { lightAt } from '../../layers/sunLight'
import { WINTER } from '../shared/levels'
import { fetchPieces, outingColor, type Outing } from './outing'

const PITCH = 58
/** px, about twice a card's in the column */
const [W, H] = [720, 360]
/** ms after the last picture the hidden map is let go */
const KEEP_MS = 20_000
/** ms for one picture: one that isn't complete by then isn't taken, and the flat map stays */
const WAIT_MS = 12_000
const LINE = 'hike'
/** How much of the picture the line may take, across and up: a card may cut its edges */
const FILL = 0.5
const CLOSEST = 14.5

const isWinter = (s: Outing) => WINTER.includes(s.level)

/** Looking uphill, so the slope faces the viewer: from the middle of the lower half to that of the upper one; north for a flat hike */
export function uphill(points: { at: [number, number]; low: number; top: number }[]): number {
  if (points.length < 4) return 0
  const byHeight = [...points].sort((a, b) => a.low + a.top - b.low - b.top)
  const half = Math.floor(points.length / 2)
  const middle = (part: typeof points, i: 0 | 1) => part.reduce((sum, p) => sum + p.at[i], 0) / part.length
  const [low, high] = [byHeight.slice(0, half), byHeight.slice(-half)]
  if (byHeight[points.length - 1].top - byHeight[0].low < 100) return 0
  return (Math.atan2(middle(high, 0) - middle(low, 0), middle(high, 1) - middle(low, 1)) * 180) / Math.PI
}

function styleOf(winter: boolean): string | maplibregl.StyleSpecification {
  if (winter) return LIGHT_STYLE
  const base = BASE_MAPS.find((b) => b.id === 'aerial')!
  return {
    version: 8,
    sources: { base: { type: 'raster', tiles: [base.tiles!], tileSize: 256, maxzoom: base.maxzoom, bounds: SWISS_BOUNDS } },
    layers: [{ id: 'base', type: 'raster', source: 'base' }],
  }
}

const aborted = () => new DOMException('Aborted', 'AbortError')

const event = (map: maplibregl.Map, name: 'load' | 'idle', signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal.aborted) return reject(aborted())
    const end = (settle: () => void) => () => {
      clearTimeout(timer)
      map.off(name, done)
      signal.removeEventListener('abort', stop)
      settle()
    }
    const done = end(resolve)
    const stop = end(() => reject(aborted()))
    const timer = setTimeout(end(() => reject(new Error(`3D picture: no ${name} in time`))), WAIT_MS)
    signal.addEventListener('abort', stop)
    map.on(name, done)
  })

/** Moves the camera so the line, as seen tilted, fills the picture's middle */
function fit(map: maplibregl.Map, line: [number, number][]) {
  for (let i = 0; i < 3; i++) {
    const at = line.map((p) => map.project(p))
    const [xs, ys] = [at.map((p) => p.x), at.map((p) => p.y)]
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const closer = Math.min((W * FILL) / Math.max(x1 - x0, 1), (H * FILL) / Math.max(y1 - y0, 1))
    map.jumpTo({ center: map.unproject([(x0 + x1) / 2, (y0 + y1) / 2]), zoom: Math.min(map.getZoom() + Math.log2(closer), CLOSEST) })
  }
}

type Studio = { winter: boolean; map: maplibregl.Map; ready: Promise<void>; failed: number; close: () => void }
let studio: Studio | null = null
let closing: ReturnType<typeof setTimeout> | undefined

function open(winter: boolean, hike: Outing): Studio {
  if (studio?.winter === winter) return studio
  studio?.close()
  const container = document.createElement('div')
  container.setAttribute('aria-hidden', 'true')
  container.style.cssText = `position:fixed;left:-9999px;top:0;width:${W}px;height:${H}px;visibility:hidden`
  document.body.append(container)
  let map: maplibregl.Map
  try {
    map = new maplibregl.Map({
      container, style: styleOf(winter), bounds: hike.bbox, interactive: false, attributionControl: false, pixelRatio: 1, fadeDuration: 0,
      canvasContextAttributes: { preserveDrawingBuffer: true }, // read back once it's drawn
    })
  } catch (e) { // no WebGL
    container.remove()
    throw e
  }
  const gone = new AbortController()
  const opened: Studio = {
    winter, map, failed: 0,
    ready: event(map, 'load', gone.signal).then(() => dress(map)),
    close: () => {
      if (studio === opened) studio = null
      gone.abort()
      map.remove()
      container.remove()
    },
  }
  opened.ready.catch(() => {}) // told by the picture that waits for it
  map.on('error', () => opened.failed++) // a tile missing
  studio = opened
  return opened
}

/** The terrain, the sky and the hike's line, on the bare map */
function dress(map: maplibregl.Map) {
  // tiles drawn larger than they are: a quarter to a tenth of the download, and a small picture shows no difference
  map.addSource('terrain', { type: 'raster-dem', tiles: [TERRAIN.tiles], tileSize: 1024, encoding: 'terrarium', maxzoom: TERRAIN.maxzoom })
  map.setTerrain({ source: 'terrain', exaggeration: TERRAIN.exaggeration })
  const { sky, horizon } = lightAt(90)
  map.setSky({ 'sky-color': sky, 'horizon-color': horizon, 'fog-color': horizon, 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.75, 'atmosphere-blend': 0 })
  map.addSource(LINE, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
  const layout = { 'line-cap': 'round', 'line-join': 'round' } as const
  map.addLayer({ id: 'hike-edge', type: 'line', source: LINE, layout, paint: { 'line-color': '#fff', 'line-width': 11 } })
  map.addLayer({ id: 'hike-line', type: 'line', source: LINE, layout, paint: { 'line-color': '#000', 'line-width': 6 } })
}

/** One hike's picture, a blob's URL; null with parts of the map missing. Rejects when aborted, late, or without WebGL */
export async function picture3d(hike: Outing, way: StageWay | undefined, signal: AbortSignal): Promise<string | null> {
  clearTimeout(closing)
  try {
    const pieces = await fetchPieces(hike, signal)
    if (signal.aborted) throw aborted()
    const at = open(isWinter(hike), hike)
    const { map } = at
    try {
      await at.ready
    } catch (e) { // its base never came: another try starts afresh
      at.close()
      throw e
    }
    if (signal.aborted) throw aborted()
    map.getSource<maplibregl.GeoJSONSource>(LINE)?.setData({ type: 'Feature', properties: {}, geometry: { type: 'MultiLineString', coordinates: pieces } })
    map.setPaintProperty('hike-line', 'line-color', outingColor(hike))
    const bearing = way ? uphill(wayPoints(way)) : 0
    const camera = map.cameraForBounds(hike.bbox, { bearing, padding: Math.round(H * 0.16) })
    map.jumpTo({ ...camera, bearing, pitch: PITCH, zoom: Math.min(camera?.zoom ?? 12, CLOSEST) })
    fit(map, pieces.flat())
    at.failed = 0
    await event(map, 'idle', signal)
    if (at.failed) return null
    const blob = await new Promise<Blob | null>((resolve) => map.getCanvas().toBlob(resolve, 'image/jpeg', 0.85))
    return blob && URL.createObjectURL(blob)
  } finally {
    clearTimeout(closing)
    closing = setTimeout(() => studio?.close(), KEEP_MS)
  }
}
