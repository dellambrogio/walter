// The geo.admin.ch API (api3.geo.admin.ch): which hiking trail closures and detours are under a click (the map
// draws them itself, WMS tiles, ../../layers/trails.ts; this only asks what a clicked one is), and places by name
// for the search (places.ts).

import type { LonLat } from '../swisstopo/types'
import type { Closure, Place } from './types'
import { SEARCH, toPlaces, type SearchResult } from './places'
import { track } from '../../ui/shared/activity'

export type { Closure } from './types'

const IDENTIFY = 'https://api3.geo.admin.ch/rest/services/api/MapServer/identify'
export const CLOSURES_LAYER = 'ch.astra.wanderland-sperrungen_umleitungen'

type Attributes = Record<string, string | null>

/** The closures and detours within `tolerance` pixels of a point, on a map of `size` pixels showing `extent` */
export async function fetchClosuresAt(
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
    layers: `all:${CLOSURES_LAYER}`,
    mapExtent: extent.join(','),
    imageDisplay: `${Math.round(size[0])},${Math.round(size[1])},96`,
    tolerance: String(tolerance),
    returnGeometry: 'false',
    lang: 'en',
    limit: '10',
  })
  const res = await track('Trail closures', fetch(`${IDENTIFY}?${params}`, { signal }))
  if (!res.ok) throw new Error(`geo.admin.ch: ${res.status}`)
  const { results } = (await res.json()) as { results?: { id: number; attributes: Attributes }[] }
  // A closure and its detour can be reported more than once (one per segment): one each is enough
  const seen = new Set<string>()
  return (results ?? []).map(({ attributes }) => closure(attributes)).filter((c) => {
    const key = `${c.kind}:${c.title}:${c.duration}`
    return !seen.has(key) && !!seen.add(key)
  })
}

const text = (a: Attributes, field: string) => a[`${field}_en`]?.trim() || a[`${field}_de`]?.trim() || null

function closure(a: Attributes): Closure {
  return {
    kind: a.sperrungen_type === 'detour' ? 'detour' : 'closure',
    title: text(a, 'title') ?? 'Hiking trail',
    reason: REASONS[text(a, 'reason') ?? ''] ?? text(a, 'reason'),
    duration: text(a, 'duration')?.replace(/\s+/g, ' ') ?? null,
    description: text(a, 'abstract'),
    provider: text(a, 'content_provider'),
    url: text(a, 'url1_link'),
    file: text(a, 'file'),
  }
}

// The English the service gives for some German reasons is off
const REASONS: Record<string, string> = { 'Stone chipping': 'Rockfall' }

export type { Place } from './types'

/** Places whose name matches `text` (at least 2 letters): towns, cantons, districts, villages, peaks, valleys, lakes */
export async function searchPlaces(text: string, signal?: AbortSignal): Promise<Place[]> {
  const query = text.trim()
  if (query.length < 2) return []
  const params = new URLSearchParams({ searchText: query, type: 'locations', sr: '4326', lang: 'en', limit: '50', origins: 'gg25,kantone,district,gazetteer' })
  const res = await track('Places', fetch(`${SEARCH}?${params}`, { signal }))
  if (!res.ok) throw new Error(`geo.admin.ch: ${res.status}`)
  const { results } = (await res.json()) as { results?: SearchResult[] }
  return toPlaces(query, results ?? [])
}
