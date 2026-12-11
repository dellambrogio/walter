// The routes under the trees: with Vegetation height on, the stages and My Hikes are dashed where they run under trees
// (5 m and taller, from the same map tiles: layers/trails.ts) and solid in the open. A vector tile's line can't be
// dashed in parts, so while it's on the lines in view are drawn here, cut into open and wooded stretches, with the
// paint of the layers they come from; those stay on the map, see-through, for the clicks and the hovers. Worked out
// for what's in view, again when the map settles; below zoom 11 the map's own lines are back.

import type * as maplibregl from 'maplibre-gl'
import { mercator } from '../ui/lookat/terrain'
import { EMPTY, ROUND, setData, type LayerContext } from './common'
import { beforeId } from '../ui/map/layerOrder'
import { VEGETATION } from './trails'
import { track } from '../ui/shared/activity'

const ID = 'canopy'
// The lines drawn again (as the map draws them: the levels and the filters chosen), each with its casing
const LINES: { layer: string; casing?: string }[] = [
  { layer: 'stages', casing: 'stages-casing' },
  { layer: 'stages-dashed' },
  { layer: 'selected', casing: 'selected-casing' },
  { layer: 'my-hikes', casing: 'my-hikes-casing' },
]
const ORIGINALS = LINES.flatMap((l) => (l.casing ? [l.casing, l.layer] : [l.layer]))
const TREE_DASH = [2.5, 1.5] // under the trees, in line widths
export const TREE_M = 5 // from here up it's a tree, not a bush
const MIN_ZOOM = 11 // below, too many lines and tiles
const KEEP = 300 // decoded tiles kept (64 KB each)

const rendered = (map: maplibregl.Map) => map.queryRenderedFeatures({ layers: LINES.map((l) => l.layer).filter((l) => map.getLayer(l)) })

// The legend's colours (FOEN), each with the lowest height it stands for
const CLASSES: [rgb: [number, number, number], metres: number][] = [
  [[255, 255, 255], 0],
  [[255, 255, 171], 1],
  [[255, 255, 87], 2],
  [[236, 252, 0], 3],
  [[171, 245, 0], 5],
  [[102, 235, 0], 15],
  [[0, 201, 30], 20],
  [[0, 158, 140], 30],
  [[0, 105, 92], 40],
]

/** The height (its class's lowest, in metres) a tile's pixel stands for: the legend's nearest colour; 0 if clear */
export function heightOf(r: number, g: number, b: number, a = 255): number {
  if (a < 128) return 0
  let best = 0
  let bestD = Infinity
  for (const [[cr, cg, cb], m] of CLASSES) {
    const d = (r - cr) ** 2 + (g - cg) ** 2 + (b - cb) ** 2
    if (d < bestD) {
      bestD = d
      best = m
    }
  }
  return best
}

type Point = [number, number]
export type Run = { points: Point[]; trees: boolean }

/** A line cut into stretches in the open and under trees: `trees` says for each sample (every `step` metres) whether
 *  it is; a gap or a stretch shorter than `minRun` metres is taken as its surroundings (a clearing, a lone tree).
 *  Each stretch ends where the next starts, so the line stays whole. */
export function runs(points: Point[], trees: boolean[], step: number, minRun = 30): Run[] {
  const flags = [...trees]
  const short = Math.ceil(minRun / step)
  // Fill the short clearings first, then drop the short stretches under trees; not at the ends: the map gives a line
  // in pieces, a tile each, that overlap a little, and the pieces must agree where they do
  for (const value of [false, true]) {
    for (let i = 0; i < flags.length; ) {
      let j = i
      while (j < flags.length && flags[j] === flags[i]) j++
      if (flags[i] === value && j - i < short && i > 0 && j < flags.length) for (let k = i; k < j; k++) flags[k] = !value
      i = j
    }
  }
  const out: Run[] = []
  for (let i = 0; i < points.length; ) {
    let j = i
    while (j < points.length && flags[j] === flags[i]) j++
    const stretch = points.slice(i, Math.min(j + 1, points.length)) // to the next one's first point
    if (stretch.length > 1) out.push({ points: stretch, trees: flags[i] })
    i = j
  }
  return out
}

const metres = ([lon1, lat1]: Point, [lon2, lat2]: Point) => {
  const k = Math.cos((((lat1 + lat2) / 2) * Math.PI) / 180)
  return Math.hypot((lon2 - lon1) * k, lat2 - lat1) * 111_320
}

/** The line's points every `step` metres (and its own ends) */
export function resample(line: Point[], step: number): Point[] {
  const out: Point[] = line.length ? [line[0]] : []
  let carry = 0
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1]
    const b = line[i]
    const d = metres(a, b)
    let t = step - carry
    while (t < d) {
      out.push([a[0] + ((b[0] - a[0]) * t) / d, a[1] + ((b[1] - a[1]) * t) / d])
      t += step
    }
    carry = d - (t - step)
    if (i === line.length - 1) out.push(b)
  }
  return out
}

// The vegetation's tiles, decoded to heights (a byte a pixel)
const tiles = new Map<string, Promise<Uint8Array | null>>()

function tile(key: string): Promise<Uint8Array | null> {
  let t = tiles.get(key)
  if (!t) {
    const [z, x, y] = key.split('/')
    t = load(VEGETATION.tiles!.replace('{z}', z).replace('{x}', x).replace('{y}', y))
    tiles.set(key, t)
    for (const k of tiles.keys()) {
      if (tiles.size <= KEEP) break
      tiles.delete(k)
    }
  }
  return t
}

async function load(url: string): Promise<Uint8Array | null> {
  try {
    const response = await fetch(url, { mode: 'cors' })
    if (!response.ok) return null // outside Switzerland: no tile
    const bitmap = await createImageBitmap(await response.blob())
    const canvas = new OffscreenCanvas(256, 256)
    const context = canvas.getContext('2d', { willReadFrequently: true })!
    context.drawImage(bitmap, 0, 0)
    bitmap.close()
    const rgba = context.getImageData(0, 0, 256, 256).data
    const heights = new Uint8Array(256 * 256)
    for (let i = 0; i < heights.length; i++) heights[i] = heightOf(rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2], rgba[i * 4 + 3])
    return heights
  } catch {
    return null
  }
}

const AROUND_M = 6 // a path's own gap in the leaves, and a forest road's, is narrower

/** Whether a point is under trees: half the pixels within AROUND_M (`r` pixels) of it are */
function underTrees(heights: Uint8Array, px: number, py: number, r: number): boolean {
  let n = 0
  let all = 0
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const x = Math.min(255, Math.max(0, px + dx))
      const y = Math.min(255, Math.max(0, py + dy))
      all++
      if (heights[y * 256 + x] >= TREE_M) n++
    }
  }
  return n * 2 >= all
}

const lines = (g: GeoJSON.Geometry): Point[][] =>
  g.type === 'LineString' ? [g.coordinates as Point[]] : g.type === 'MultiLineString' ? (g.coordinates as Point[][]) : []

// The map's own lines: see-through while ours are drawn, their opacity kept to put back
const kept = new Map<string, unknown>()
function originals(map: maplibregl.Map, visible: boolean) {
  for (const id of ORIGINALS) {
    if (!map.getLayer(id)) continue
    if (!visible && !kept.has(id)) {
      kept.set(id, map.getPaintProperty(id, 'line-opacity'))
      map.setPaintProperty(id, 'line-opacity', 0)
    } else if (visible && kept.has(id)) {
      map.setPaintProperty(id, 'line-opacity', kept.get(id) as number)
      kept.delete(id)
    }
  }
}

let generation = 0

async function update(map: maplibregl.Map) {
  const mine = ++generation
  const zoom = map.getZoom()
  if (zoom < MIN_ZOOM) {
    setData(map, ID, EMPTY)
    originals(map, true)
    return
  }
  const z = zoom < 13 ? 14 : 15 // pixels of ~6 m, ~3 m: enough for a path's few metres
  const n = 2 ** z
  const pixel = (40_075_017 * Math.cos((map.getCenter().lat * Math.PI) / 180)) / n / 256
  const step = Math.max(4, pixel)
  const r = Math.max(1, Math.round(AROUND_M / pixel))
  // The lines in view, their samples, and the tiles these fall in
  const sampled: { layer: string; properties: GeoJSON.GeoJsonProperties; points: Point[]; at: [key: string, px: number, py: number][] }[] = []
  const keys = new Set<string>()
  for (const f of rendered(map)) {
    for (const line of lines(f.geometry)) {
      const points = resample(line, step)
      const at = points.map(([lon, lat]): [string, number, number] => {
        const [mx, my] = mercator(lon, lat)
        const tx = Math.floor(mx * n)
        const ty = Math.floor(my * n)
        const key = `${z}/${tx}/${ty}`
        keys.add(key)
        return [key, Math.floor((mx * n - tx) * 256), Math.floor((my * n - ty) * 256)]
      })
      sampled.push({ layer: f.layer.id, properties: f.properties, points, at })
    }
  }
  const loaded = new Map(await track('Vegetation height', Promise.all([...keys].map(async (k) => [k, await tile(k)] as const))))
  if (mine !== generation) return // the map moved on
  const features: GeoJSON.Feature[] = []
  for (const { layer, properties, points, at } of sampled) {
    const trees = at.map(([key, px, py]) => {
      const heights = loaded.get(key)
      return !!heights && underTrees(heights, px, py, r)
    })
    for (const r of runs(points, trees, step)) {
      features.push({ type: 'Feature', properties: { ...properties, _layer: layer, _trees: r.trees }, geometry: { type: 'LineString', coordinates: r.points } })
    }
  }
  setData(map, ID, { type: 'FeatureCollection', features })
  originals(map, false)
}

/** Our copies of the lines: each casing and line with its layer's paint, solid in the open (or as its layer dashes),
 *  dashed and without the casing under the trees. Added when first needed, so they copy the paint as it is then. */
function addCopies(map: maplibregl.Map) {
  if (map.getLayer(`${ID}-stages`)) return
  const before = beforeId(map, ID)
  const paint = (id: string) => {
    const p: Record<string, unknown> = {}
    for (const k of ['line-color', 'line-width', 'line-opacity', 'line-dasharray'] as const) {
      const v = map.getPaintProperty(id, k)
      if (v !== undefined) p[k] = v
    }
    return p
  }
  const of = (layer: string, trees: boolean): maplibregl.FilterSpecification => ['all', ['==', ['get', '_layer'], layer], ['==', ['get', '_trees'], trees]]
  for (const { layer, casing } of LINES) {
    if (!map.getLayer(layer)) continue
    const own = paint(layer)
    const layout = map.getLayoutProperty(layer, 'line-cap') ? ROUND : {}
    if (casing && map.getLayer(casing)) {
      map.addLayer({ id: `${ID}-${casing}`, type: 'line', source: ID, filter: of(layer, false), layout, paint: paint(casing) }, before)
    }
    map.addLayer({ id: `${ID}-${layer}`, type: 'line', source: ID, filter: of(layer, false), layout, paint: own }, before)
    map.addLayer(
      { id: `${ID}-${layer}-trees`, type: 'line', source: ID, filter: of(layer, true), layout: { 'line-cap': 'butt' }, paint: { ...own, 'line-dasharray': TREE_DASH } },
      before,
    )
  }
}

export function addCanopy({ map }: LayerContext) {
  map.addSource(ID, { type: 'geojson', data: EMPTY })
}

let listening: (() => void) | null = null
let done = '' // what the lines were worked out for

/** Dashes the routes under the trees while Vegetation height is on */
export function setCanopy(map: maplibregl.Map, on: boolean) {
  if (!on) {
    if (listening) map.off('idle', listening)
    listening = null
    done = ''
    generation++
    setData(map, ID, EMPTY)
    originals(map, true)
    return
  }
  if (listening) return
  addCopies(map)
  // Whenever the map settles: again if the view, or the lines drawn (their tiles came, a level or a filter changed,
  // My Hikes shown), did. Our own drawing settles it too, and then nothing changed.
  listening = () => {
    const c = map.getCenter()
    const drawn = rendered(map)
    let hash = drawn.length
    for (const f of drawn) for (const ch of `${f.layer.id}${f.id ?? f.properties.id ?? ''}`) hash = (hash * 31 + ch.charCodeAt(0)) | 0
    const now = `${map.getZoom().toFixed(2)}/${c.lng.toFixed(5)}/${c.lat.toFixed(5)}/${hash}`
    if (now === done) return
    done = now
    void update(map)
  }
  map.on('idle', listening)
  listening()
}
