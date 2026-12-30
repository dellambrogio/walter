// The geo.admin.ch API (api3.geo.admin.ch): which closures and detours of the trails and routes are under a click (the map
// draws them itself, WMS tiles, ../../layers/trails.ts; this only asks what a clicked one is), and places by name
// for the search (places.ts).

import type { BBox, LonLat } from '../swisstopo/types'
import type { Closure, ClosureLine, Place, WildlifeArea } from './types'
import { SEARCH, toPlaces, type SearchResult } from './places'
import { askJson } from '../json'

export type { Closure, ClosureLine, WildlifeArea } from './types'

const IDENTIFY = 'https://api3.geo.admin.ch/rest/services/api/MapServer/identify'
export const CLOSURES_LAYER = 'ch.astra.wanderland-sperrungen_umleitungen'
/** SchweizMobil's cycling, mountain bike and skating routes' */
export const RIDE_CLOSURES_LAYERS = {
  cycling: 'ch.astra.veloland-sperrungen_umleitungen',
  mtb: 'ch.astra.mountainbikeland-sperrungen_umleitungen',
  skating: 'ch.astra.skatingland-sperrungen_umleitungen',
}
export const WILDLIFE_LAYER = 'ch.bafu.wrz-wildruhezonen_portal'
export const DOGS_LAYER = 'ch.bafu.alpweiden-herdenschutzhunde'

type Attributes = Record<string, string | null>

/** The closures and detours within `tolerance` pixels of a point, on a map of `size` pixels showing `extent` */
export async function fetchClosuresAt(
  layers: string[],
  [lon, lat]: LonLat,
  extent: [number, number, number, number], // west, south, east, north
  size: [number, number],
  signal?: AbortSignal,
  tolerance = 8,
): Promise<Closure[]> {
  const params = new URLSearchParams({
    geometryType: 'esriGeometryPoint',
    geometry: `${lon},${lat}`,
    sr: '4326',
    layers: `all:${layers.join(',')}`,
    mapExtent: extent.join(','),
    imageDisplay: `${Math.round(size[0])},${Math.round(size[1])},96`,
    tolerance: String(tolerance),
    returnGeometry: 'false',
    lang: 'en',
    limit: '10',
  })
  const { results } = await askJson<{ results?: { id: number; attributes: Attributes }[] }>('Trail closures', 'geo.admin.ch', `${IDENTIFY}?${params}`, signal)
  // A closure and its detour can be reported more than once (one per segment): one each is enough
  const seen = new Set<string>()
  return (results ?? []).map(({ attributes }) => closure(attributes)).filter((c) => {
    const key = `${c.kind}:${c.title}:${c.duration}`
    return !seen.has(key) && !!seen.add(key)
  })
}

const CELL = 0.1 // degrees: hikes near each other ask the same, and not where exactly one is
const PAGE = 200 // the service's most at once
const areas = new Map<string, Promise<ClosureLine[]>>() // asked once until the page is reloaded; a failure is asked again

/** The closures and detours around a line, with theirs */
export function fetchClosuresIn(line: LonLat[], layer = CLOSURES_LAYER): Promise<ClosureLine[]> {
  const lons = line.map((p) => p[0])
  const lats = line.map((p) => p[1])
  const down = (v: number) => (Math.floor(v / CELL) * CELL).toFixed(1)
  const up = (v: number) => ((Math.floor(v / CELL) + 1) * CELL).toFixed(1)
  const bounds = [down(Math.min(...lons)), down(Math.min(...lats)), up(Math.max(...lons)), up(Math.max(...lats))].join(',')
  const key = `${layer}:${bounds}`
  let asked = areas.get(key)
  if (!asked) {
    asked = closuresIn(layer, bounds)
    areas.set(key, asked)
    asked.catch(() => areas.delete(key))
  }
  return asked
}

type ClosureFeature = { geometry?: { type: string; coordinates: unknown }; properties: Attributes }

async function closuresIn(layer: string, bounds: string): Promise<ClosureLine[]> {
  const found: ClosureLine[] = []
  for (let offset = 0; ; offset += PAGE) {
    const params = new URLSearchParams({
      geometryType: 'esriGeometryEnvelope', geometry: bounds, sr: '4326', layers: `all:${layer}`, mapExtent: bounds, imageDisplay: '1000,1000,96',
      tolerance: '0', returnGeometry: 'true', geometryFormat: 'geojson', lang: 'en', limit: String(PAGE), offset: String(offset),
    })
    const { results = [] } = await askJson<{ results?: ClosureFeature[] }>('Trail closures', 'geo.admin.ch', `${IDENTIFY}?${params}`)
    for (const { geometry, properties } of results) {
      const lines = geometry?.type === 'LineString' ? [geometry.coordinates] : geometry?.type === 'MultiLineString' ? (geometry.coordinates as unknown[]) : []
      for (const line of lines) found.push({ ...closure(properties), line: (line as number[][]).map(([lon, lat]) => [lon, lat]) })
    }
    if (results.length < PAGE) return found
  }
}

const text = (a: Attributes, field: string) => a[`${field}_en`]?.trim() || a[`${field}_de`]?.trim() || null

const RIDE_LANDS = ['veloland', 'mtbland', 'skatingland']

function closure(a: Attributes): Closure {
  const route = RIDE_LANDS.includes(a.land ?? '')
  return {
    ...(route ? { route } : {}),
    kind: a.sperrungen_type === 'detour' ? 'detour' : 'closure',
    title: text(a, 'title') ?? (route ? 'Route' : 'Hiking trail'),
    reason: REASONS[text(a, 'reason') ?? ''] ?? text(a, 'reason'),
    duration: text(a, 'duration')?.replace(/\s+/g, ' ').replace(/^unt\S+ f\S+ther notice$/i, 'until further notice') ?? null,
    description: text(a, 'abstract'),
    provider: text(a, 'content_provider'),
    url: text(a, 'url1_link'),
    file: text(a, 'file'),
  }
}

// The English the service gives for some German reasons is off
const REASONS: Record<string, string> = { 'Stone chipping': 'Rockfall' }

export type { Place } from './types'

type RawGeometry = {
  type?: string
  coordinates?: unknown
  rings?: LonLat[][]
}

type WildlifeResult = {
  id?: number | string
  featureId?: number | string
  attributes?: Record<string, string | null>
  properties?: Record<string, string | null>
  geometry?: RawGeometry
}

function parsePolygons(geom?: RawGeometry): LonLat[][][] {
  if (!geom) return []
  if (geom.type === 'Polygon' && Array.isArray(geom.coordinates)) {
    return [geom.coordinates as LonLat[][]]
  }
  if (geom.type === 'MultiPolygon' && Array.isArray(geom.coordinates)) {
    return geom.coordinates as LonLat[][][]
  }
  if (Array.isArray(geom.rings) && geom.rings.length > 0) {
    return [geom.rings]
  }
  return []
}

function polygonBBox(polygons: LonLat[][][]): BBox | null {
  let west = Infinity, south = Infinity, east = -Infinity, north = -Infinity
  for (const poly of polygons) {
    const outer = poly[0]
    if (!outer) continue
    for (const [lon, lat] of outer) {
      if (lon < west) west = lon
      if (lon > east) east = lon
      if (lat < south) south = lat
      if (lat > north) north = lat
    }
  }
  return Number.isFinite(west) ? [west, south, east, north] : null
}

async function fetchLayerPolygons(
  layerId: string,
  label: string,
  bounds: BBox,
  size: [number, number],
  signal?: AbortSignal,
): Promise<WildlifeArea[]> {
  const params = new URLSearchParams({
    geometryType: 'esriGeometryEnvelope',
    geometry: bounds.join(','),
    sr: '4326',
    layers: `all:${layerId}`,
    mapExtent: bounds.join(','),
    imageDisplay: `${Math.round(size[0])},${Math.round(size[1])},96`,
    tolerance: '0',
    returnGeometry: 'true',
    geometryFormat: 'geojson',
    lang: 'en',
    limit: '50',
  })
  const { results } = await askJson<{ results?: WildlifeResult[] }>(label, 'geo.admin.ch', `${IDENTIFY}?${params}`, signal)
  const out: WildlifeArea[] = []
  for (const r of results ?? []) {
    const polygons = parsePolygons(r.geometry)
    const bbox = polygonBBox(polygons)
    if (!bbox || !polygons.length) continue
    const rawId = r.featureId ?? r.id ?? out.length
    const id = typeof rawId === 'number' ? rawId : Number.parseInt(String(rawId), 10) || out.length
    const props = r.properties ?? r.attributes ?? {}
    const name = props.name?.trim() || props.obj_name?.trim() || props.bezeichnung?.trim() || null
    out.push({ id, name, polygons, bbox })
  }
  return out
}

/** Wildlife area polygons (`ch.bafu.wrz-wildruhezonen_portal`) overlapping `bounds` */
export function fetchWildlifeAreas(bounds: BBox, size: [number, number], signal?: AbortSignal): Promise<WildlifeArea[]> {
  return fetchLayerPolygons(WILDLIFE_LAYER, 'Wildlife areas', bounds, size, signal)
}

/** Guardian dog alp polygons (`ch.bafu.alpweiden-herdenschutzhunde`) overlapping `bounds` */
export function fetchDogAreas(bounds: BBox, size: [number, number], signal?: AbortSignal): Promise<WildlifeArea[]> {
  return fetchLayerPolygons(DOGS_LAYER, 'Guardian dogs', bounds, size, signal)
}

/** Places whose name matches `text` (at least 2 letters): towns, cantons, districts, villages, peaks, valleys, lakes */
export async function searchPlaces(text: string, signal?: AbortSignal): Promise<Place[]> {
  const query = text.trim()
  if (query.length < 2) return []
  const params = new URLSearchParams({ searchText: query, type: 'locations', sr: '4326', lang: 'en', limit: '50', origins: 'gg25,kantone,district,gazetteer' })
  const { results } = await askJson<{ results?: SearchResult[] }>('Places', 'geo.admin.ch', `${SEARCH}?${params}`, signal)
  return toPlaces(query, results ?? [])
}
