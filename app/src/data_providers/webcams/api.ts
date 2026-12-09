// The webcams found by crawling (data/webcam): read from the static bundle; an older bundle without them gives none

import { getOptionalJson } from '../bundle'
import type { CrawledWebcamCollection } from './types'

export type * from './types'

const EMPTY: CrawledWebcamCollection = { type: 'FeatureCollection', features: [] }

/** The crawled cameras, or none when the bundle doesn't have them */
export async function fetchCrawledWebcams(): Promise<CrawledWebcamCollection> {
  return (await getOptionalJson<CrawledWebcamCollection>('webcams.geojson')) ?? EMPTY
}
