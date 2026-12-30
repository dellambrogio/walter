import type { StageDetail } from '../../data_providers/swissmobility/api'
import { siteLink } from '../shared/deeplink'

/** A link to a hike, the way round it's shown; with the hiking day once it's planned. Not the map's place, nor the filters */
export function hikeLink(stage: Pick<StageDetail, 'id' | 'swapped'>, here: string, day?: string): string {
  const url = new URL(siteLink(here))
  url.hash = new URLSearchParams({ stage: stage.id, ...(stage.swapped ? { rev: '1' } : {}), ...(day ? { wxd: day } : {}) }).toString()
  return url.toString()
}
