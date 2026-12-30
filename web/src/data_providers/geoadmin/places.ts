// Places by name from the federal geoportal's search (SearchServer, type=locations): municipalities, cantons,
// districts, and from swisstopo's names (swissNAMES3D) the villages, peaks and passes, valleys, massifs and glaciers,
// landscapes and lakes. The rest it finds (buildings, roads, rail tracks, stops, field names) is left out.

import type { Place } from './types'

export const SEARCH = 'https://api3.geo.admin.ch/rest/services/api/SearchServer'

type Attrs = {
  origin: string
  objectclass?: string
  label: string
  detail?: string
  lat: number
  lon: number
  geom_st_box2d?: string
}
export type SearchResult = { id: number | string; attrs: Attrs }

// The names kept, and in which order a kind is listed when the names match as well
const KINDS: Record<string, number> = {
  GG25: 0, // municipality
  KANTONE: 0,
  DISTRICT: 1,
  TLM_GEBIETSNAME: 1, // landscape (Oberengadin), territory
  TLM_NAME_PKT: 2, // peak, hill, pass
  TLM_GELAENDENAME: 2, // valley, massif, glacier, crest
  TLM_SIEDLUNGSNAME: 3, // village, hamlet, part of a town
  TLM_STEHENDES_GEWAESSER: 3, // lake
}

const kindOf = (a: Attrs) => (a.origin === 'gazetteer' ? (a.objectclass ?? '') : a.origin).toUpperCase()

const plain = (html: string) => html.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

/** What a place is, in a word: the search's own English, a little mended */
function kindLabel(a: Attrs, kind: string): string {
  if (kind === 'GG25') return 'Municipality'
  if (kind === 'KANTONE') return 'Canton'
  if (kind === 'DISTRICT') return 'District'
  const label = plain(a.label.match(/<i>(.*?)<\/i>/)?.[1] ?? '')
  if (/peak/i.test(label)) return 'Peak'
  if (/hill/i.test(label)) return 'Hill'
  if (!label || /populated place/i.test(label)) return 'Village'
  if (/part of a ward/i.test(label)) return 'Part of town'
  return label[0].toUpperCase() + label.slice(1)
}

/** The search's results as places: only the kinds kept, each once, the best matches first */
export function toPlaces(text: string, results: SearchResult[], limit = 6): Place[] {
  const query = fold(text)
  const seen = new Set<string>()
  const places: (Place & { rank: number; order: number })[] = []
  results.forEach(({ id, attrs: a }, order) => {
    const kind = kindOf(a)
    const rank = KINDS[kind]
    if (rank === undefined || !Number.isFinite(a.lon) || !Number.isFinite(a.lat)) return
    const label = a.label.replace(/<i>.*?<\/i>/, '')
    const name = plain(label.match(/<b>([\s\S]*?)<\/b>/)?.[1] ?? label).replace(/\s*\([A-Z,]*\)$/, '') // "Zermatt (VS)" → "Zermatt"
    if (!name) return
    // After the name: "(VS) - Zermatt", or "(BE,LU) - Grosshöchstetten,Urtenen-Schönbühl,…"
    const rest = plain(label.replace(/<b>[\s\S]*?<\/b>/, ''))
    const canton = (a.origin === 'gg25' ? a.label : rest).match(/\(([A-Z]{2}(?:,[A-Z]{2})*)\)/)?.[1]?.replace(/,/g, ', ')
    const towns = rest.split(' - ')[1]?.split(',').map((t) => t.trim()).filter((t) => t && t !== name)
    const where = [canton, towns?.length ? towns.slice(0, 2).join(', ') + (towns.length > 2 ? '…' : '') : null].filter(Boolean).join(' · ') || null
    const bbox = box(a.geom_st_box2d)
    // The same place under each of its names (Oberengadin, Alta Engadina, Haute Engadine), or twice: once
    const key = `${kind}:${bbox ? bbox.map((v) => v.toFixed(3)).join(',') : `${a.lon.toFixed(3)},${a.lat.toFixed(3)}`}`
    const named = `${kind}:${fold(name)}:${a.lon.toFixed(2)},${a.lat.toFixed(2)}`
    if (seen.has(key) || seen.has(named)) return
    seen.add(key).add(named)
    places.push({ id: `${a.origin}:${id}`, name, kind: kindLabel(a, kind), where, center: [a.lon, a.lat], bbox, rank, order })
  })
  // A municipality and the village it's named after are one place to whoever searches it: the municipality's extent, with
  // the village as its middle (its own is often up a mountain)
  const listed = places.filter((village) => {
    if (village.kind !== 'Village') return true
    const town = places.find((p) => p.kind === 'Municipality' && fold(p.name) === fold(village.name) && p.where === village.where)
    if (town) town.center = village.center
    return !town
  })
  // A name that is what was typed first ("Säntis", not "Säntisblick"), then one that starts with it, then by kind
  const match = (p: Place) => (fold(p.name) === query ? 0 : fold(p.name).startsWith(query) ? 1 : 2)
  return listed
    .sort((x, y) => match(x) - match(y) || x.rank - y.rank || x.order - y.order)
    .slice(0, limit)
    .map(({ rank: _rank, order: _order, ...p }) => p)
}

/** "BOX(9.67 46.33,9.83 46.46)" → [west, south, east, north]; null for a point */
function box(text?: string): Place['bbox'] {
  const n = text?.match(/-?\d+(\.\d+)?/g)?.map(Number)
  if (!n || n.length !== 4 || n.some((v) => !Number.isFinite(v))) return null
  const [w, s, e, north] = n
  return e - w < 1e-4 && north - s < 1e-4 ? null : [w, s, e, north]
}
