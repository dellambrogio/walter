import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson'

/** The danger level, 1 (low) to 5 (very high); 0: no rating for the region (e.g. outside the season) */
export type DangerLevel = 0 | 1 | 2 | 3 | 4 | 5

/** One warning region of today's avalanche bulletin */
export type AvalancheRegion = {
  /** SLF's id, e.g. CH-1111 */
  id: string
  name: string
  level: DangerLevel
  /** The level as SLF writes it, e.g. "3+" (its subdivision: 3-, 3, 3+); '' without a rating */
  label: string
  /** One line per avalanche problem: its type, where (elevation, aspects), e.g. "Wind slab · above 2200 m · N, NE, E" */
  problems: string[]
  /** When the bulletin stops being valid, ISO */
  until: string | null
}

/** The bulletin's regions on the map: GeoJSON with the region's facts, `problems` as one string of lines */
export type AvalancheCollection = FeatureCollection<Polygon | MultiPolygon, Omit<AvalancheRegion, 'problems'> & { problems: string }>

/** What SLF's API sends (CAAML v6 as GeoJSON): only what we read */
export type BulletinFeature = {
  geometry: Polygon | MultiPolygon
  properties: {
    regions: { regionID: string; name: string }[]
    validTime?: { startTime: string; endTime: string }
    dangerRatings?: { mainValue: string; customData?: { CH?: { subdivision?: string } } }[]
    avalancheProblems?: { problemType: string; elevation?: { lowerBound?: string; upperBound?: string }; aspects?: string[] }[]
  }
}
