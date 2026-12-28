import type { FeatureCollection, MultiPolygon, Polygon } from 'geojson'

/** The danger level, 1 (low) to 5 (very high); 0: no rating for the region (e.g. outside the season) */
export type DangerLevel = 0 | 1 | 2 | 3 | 4 | 5

/** A danger level and how SLF writes it: 3, "3+" */
export type Rating = { level: DangerLevel; label: string }

/** When a rating or a problem holds: earlier is the morning, later the afternoon */
export type ValidPeriod = 'all_day' | 'earlier' | 'later'

/** One warning region of today's avalanche bulletin */
export type AvalancheRegion = {
  /** SLF's id, e.g. CH-1111 */
  id: string
  name: string
  level: DangerLevel
  /** The level as SLF writes it, e.g. "3+" (its subdivision: 3-, 3, 3+); '' without a rating */
  label: string
  /** The morning's and the afternoon's ratings where the bulletin tells them apart ('' and 0: none); null: one for the day */
  halves: { morning: Rating; afternoon: Rating } | null
  /** One line per avalanche problem: its type, where (elevation, aspects), e.g. "Wind slab · above 2200 m · N, NE, E" */
  problems: string[]
  /** When the bulletin stops being valid, ISO */
  until: string | null
}

/** The bulletin's regions on the map: GeoJSON with the region's facts, `problems` and the morning's and
 * afternoon's ratings (`halves`) as one string of lines each ('' without) */
export type AvalancheCollection = FeatureCollection<Polygon | MultiPolygon, Omit<AvalancheRegion, 'problems' | 'halves'> & { problems: string; halves: string }>

/** What SLF's API sends (CAAML v6 as GeoJSON): only what we read */
export type BulletinFeature = {
  geometry: Polygon | MultiPolygon
  properties: {
    regions: { regionID: string; name: string }[]
    validTime?: { startTime: string; endTime: string }
    dangerRatings?: { mainValue: string; validTimePeriod?: ValidPeriod; customData?: { CH?: { subdivision?: string } } }[]
    avalancheProblems?: { problemType: string; dangerRatingValue?: string; customData?: { CH?: { subdivision?: string } }; validTimePeriod?: ValidPeriod; elevation?: { lowerBound?: string; upperBound?: string }; aspects?: string[] }[]
  }
}

/** The bundle's copy of the bulletin (data/weather/avalanches.py) */
export type BulletinFile = {
  retrieved: string // when the SLF was asked, ISO
  nextUpdate: string | null // when the next bulletin is due, ISO
  features: BulletinFeature[]
}
