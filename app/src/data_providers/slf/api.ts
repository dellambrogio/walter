// The avalanche bulletin of the SLF (WSL Institute for Snow and Avalanche Research): its warning regions with
// today's danger level and avalanche problems, asked live from aws.slf.ch (CAAML as GeoJSON, ~170 kB compressed),
// once per page load. Open data, CC BY 4.0: "Source: SLF" must show wherever it's used.

import { track } from '../../ui/shared/activity'
import type { AvalancheCollection, AvalancheRegion, BulletinFeature, DangerLevel } from './types'

export type * from './types'

const URL = 'https://aws.slf.ch/api/bulletin/caaml/en/geojson'
/** The bulletin on SLF's site, for the whole text */
export const BULLETIN_PAGE = 'https://www.slf.ch/en/avalanche-bulletin-and-snow-situation/'
export const ATTRIBUTION = 'Avalanche bulletin: SLF'

const LEVELS: Record<string, DangerLevel> = { low: 1, moderate: 2, considerable: 3, high: 4, very_high: 5 }
export const LEVEL_NAMES = ['No rating', 'Low', 'Moderate', 'Considerable', 'High', 'Very high'] as const
const PROBLEMS: Record<string, string> = {
  new_snow: 'New snow',
  wind_slab: 'Wind slab',
  persistent_weak_layers: 'Persistent weak layers',
  wet_snow: 'Wet snow',
  gliding_snow: 'Gliding snow',
  favourable_situation: 'Favourable situation',
  no_distinct_avalanche_problem: 'No distinct avalanche problem',
}
const SUBDIVISION: Record<string, string> = { minus: '-', plus: '+' }

const height = (bound: string) => (/^\d+$/.test(bound) ? `${Number(bound).toLocaleString('de-CH')} m` : bound.replace(/_/g, ' '))

/** A region's facts from the API's feature (the highest of its ratings, e.g. morning and afternoon) */
export function region(f: BulletinFeature): AvalancheRegion {
  const p = f.properties
  let level: DangerLevel = 0
  let label = ''
  for (const r of p.dangerRatings ?? []) {
    const l = LEVELS[r.mainValue] ?? 0
    if (l > level) {
      level = l
      label = `${l}${SUBDIVISION[r.customData?.CH?.subdivision ?? ''] ?? ''}`
    }
  }
  const problems = (p.avalancheProblems ?? []).map((a) => {
    const where = a.elevation?.lowerBound ? `above ${height(a.elevation.lowerBound)}` : a.elevation?.upperBound ? `below ${height(a.elevation.upperBound)}` : ''
    const aspects = a.aspects?.length === 8 ? 'all aspects' : (a.aspects ?? []).join(', ')
    return [PROBLEMS[a.problemType] ?? a.problemType.replace(/_/g, ' '), where, aspects].filter(Boolean).join(' · ')
  })
  return { id: p.regions[0]?.regionID ?? '', name: p.regions.map((r) => r.name).join(', '), level, label, problems: [...new Set(problems)], until: p.validTime?.endTime ?? null }
}

/** Today's bulletin, its regions on the map */
export async function fetchAvalanches(signal?: AbortSignal): Promise<AvalancheCollection> {
  const response = await track('Avalanche bulletin', fetch(URL, { signal }))
  if (!response.ok) throw new Error(`SLF bulletin: ${response.status}`)
  const data = (await response.json()) as { features: BulletinFeature[] }
  return {
    type: 'FeatureCollection',
    features: data.features.map((f) => {
      const r = region(f)
      return { type: 'Feature', geometry: f.geometry, properties: { ...r, problems: r.problems.join('\n') } }
    }),
  }
}
