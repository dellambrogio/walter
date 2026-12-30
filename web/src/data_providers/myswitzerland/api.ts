// Stage descriptions and photos from Switzerland Tourism's open data (MySwitzerland), prepared at build time; and the
// cross-country centres and routes made from its cross-country routes (with OpenStreetMap's services)

import { getJson, getOptionalJson } from '../bundle'
import type { StageInfo, XcCentre, XcRoute } from './types'

export type * from './types'

/** The stage's description and photo, or null when there is none (or no myswitzerland.json in the bundle) */
export async function fetchStageInfo(id: string, signal?: AbortSignal): Promise<StageInfo | null> {
  try {
    const all = await getJson<Record<string, StageInfo>>('myswitzerland.json', signal)
    return all[id] ?? null
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw e
    return null
  }
}

/** The cross-country centres; null when the bundle has none */
export const fetchXcCentres = () => getOptionalJson<XcCentre[]>('xc_centres.json')

/** The SchweizMobil routes a ski trail is on (none: []) */
export async function fetchTrailRoutes(trailId: string): Promise<XcRoute[]> {
  const all = await getOptionalJson<Record<string, XcRoute[]>>('xc_routes.json')
  return all?.[trailId] ?? []
}
