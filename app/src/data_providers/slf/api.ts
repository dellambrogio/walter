// The avalanche bulletin of the SLF (WSL Institute for Snow and Avalanche Research): its warning regions with
// today's danger level and avalanche problems (CAAML as GeoJSON), once per page load: the bundle's copy, made by every
// deploy (data/weather/avalanches.py), as the SLF asks not to serve an app's visitors itself; or from aws.slf.ch when the
// copy may be out of date (isCurrent). Open data, CC BY 4.0: "Source: SLF" must show wherever it's used.

import { getOptionalJson } from '../bundle'
import { askJson } from '../json'
import type { AvalancheCollection, AvalancheRegion, BulletinFeature, BulletinFile, DangerLevel, Rating } from './types'

export type * from './types'

const URL = 'https://aws.slf.ch/api/bulletin/caaml/en/geojson'
/** The bulletin on SLF's site, for the whole text */
export const BULLETIN_PAGE = 'https://www.slf.ch/en/avalanche-bulletin-and-snow-situation/'
/** The same bulletin on White Risk, the SLF's portal and app for avalanche prevention */
export const WHITE_RISK_PAGE = 'https://whiterisk.ch/en/conditions/bulletin'
/** White Risk's map of the avalanches people have reported, which the SLF doesn't verify; its data has no public API */
export const REPORTED_AVALANCHES_PAGE = 'https://whiterisk.ch/en/conditions/current-avalanches'
export const ATTRIBUTION = 'Avalanche bulletin: SLF'

export const LEVELS: Record<string, DangerLevel> = { low: 1, moderate: 2, considerable: 3, high: 4, very_high: 5 }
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
export const SUBDIVISION: Record<string, string> = { minus: '-', plus: '+' }

const height = (bound: string) => (/^\d+$/.test(bound) ? `${Number(bound).toLocaleString('de-CH')} m` : bound.replace(/_/g, ' '))

/** The highest of some ratings; level 0 without any */
function highest(ratings: NonNullable<BulletinFeature['properties']['dangerRatings']>): Rating {
  let top: Rating = { level: 0, label: '' }
  for (const r of ratings) {
    const level = LEVELS[r.mainValue] ?? 0
    if (level > top.level) top = { level, label: `${level}${SUBDIVISION[r.customData?.CH?.subdivision ?? ''] ?? ''}` }
  }
  return top
}

/** A region's facts from the API's feature: the day's highest rating, and the morning's and afternoon's where they differ */
export function region(f: BulletinFeature): AvalancheRegion {
  const p = f.properties
  const ratings = p.dangerRatings ?? []
  const { level, label } = highest(ratings)
  // a rating for the whole day counts in both halves
  const morning = highest(ratings.filter((r) => r.validTimePeriod !== 'later'))
  const afternoon = highest(ratings.filter((r) => r.validTimePeriod !== 'earlier'))
  const halves = morning.label === afternoon.label ? null : { morning, afternoon }
  const problems = (p.avalancheProblems ?? []).map((a) => {
    const where = a.elevation?.lowerBound ? `above ${height(a.elevation.lowerBound)}` : a.elevation?.upperBound ? `below ${height(a.elevation.upperBound)}` : ''
    const aspects = a.aspects?.length === 8 ? 'all aspects' : (a.aspects ?? []).join(', ')
    const when = a.validTimePeriod === 'earlier' ? 'morning' : a.validTimePeriod === 'later' ? 'afternoon' : ''
    return [PROBLEMS[a.problemType] ?? a.problemType.replace(/_/g, ' '), where, aspects, when].filter(Boolean).join(' · ')
  })
  return { id: p.regions[0]?.regionID ?? '', name: p.regions.map((r) => r.name).join(', '), level, label, halves, problems: [...new Set(problems)], until: p.validTime?.endTime ?? null }
}

/** A rating in words: "3+ · Considerable" */
export const ratingText = (r: Rating) => (r.level ? `${r.label} · ${LEVEL_NAMES[r.level]}` : 'No danger rating')

const COPY_HOURS = 4 // the site is deployed about every 3 h, and within the hour when the bulletin changes

/** Whether the bundle's copy still holds: the next bulletin isn't due, and it's recent, as the SLF can change one before
 *  that. An old danger level must never show */
export function isCurrent(file: BulletinFile, now: number): boolean {
  const age = now - Date.parse(file.retrieved)
  return age < COPY_HOURS * 3600_000 && (file.nextUpdate === null || now < Date.parse(file.nextUpdate))
}

/** The bulletin in force, as the SLF sends it: the bundle's copy while it holds */
export async function fetchBulletin(signal?: AbortSignal): Promise<BulletinFeature[]> {
  const copy = await getOptionalJson<BulletinFile>('avalanches/index.json')
  return (copy && isCurrent(copy, Date.now()) ? copy : await askJson<{ features: BulletinFeature[] }>('Avalanche bulletin', 'SLF bulletin', URL, signal)).features
}

/** Today's bulletin, its regions on the map */
export async function fetchAvalanches(signal?: AbortSignal): Promise<AvalancheCollection> {
  const features = await fetchBulletin(signal)
  return {
    type: 'FeatureCollection',
    features: features.map((f) => {
      const r = region(f)
      const halves = r.halves ? `Morning: ${ratingText(r.halves.morning)}\nAfternoon: ${ratingText(r.halves.afternoon)}` : ''
      // on the map, a line each: the clock's AM and PM, as a region has little room
      const label = r.halves ? `AM ${r.halves.morning.label || '-'}\nPM ${r.halves.afternoon.label || '-'}` : r.label
      return { type: 'Feature', geometry: f.geometry, properties: { ...r, label, halves, problems: r.problems.join('\n') } }
    }),
  }
}
