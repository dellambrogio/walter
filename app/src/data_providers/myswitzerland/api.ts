// Stage descriptions and photos from Switzerland Tourism's open data (MySwitzerland), prepared at build time

import { getJson } from '../bundle'
import type { StageInfo } from './types'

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
