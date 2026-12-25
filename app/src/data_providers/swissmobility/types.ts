// What comes out of SchweizMobil (Wanderland Schweiz): the signposted hiking routes and their stages, as
// prepared into the static bundle by data/export/export_static.py

import type { DayTravel } from '../sbb/types'
import type { BBox, LonLat, Profile, XY } from '../swisstopo/types'
import type { StagePoint } from '../meteoswiss/types'

/**
 * Route network: national, regional and local routes and the accessible (barrier-free) ones (summer), and the snowshoe and
 * winter hiking trails, each a route with one stage
 */
export type Level = 'national' | 'regional' | 'local' | 'handicap' | 'snowshoe' | 'winter'
/** SchweizMobil's ratings for fitness and technique */
export type Grade = 'easy' | 'medium' | 'difficult'

/** Enough to name and link a stage */
export type StageRef = {
  /** "<route nr>.<stage nr>", e.g. "1.01" */
  id: string
  nr: number
  from_name: string
  to_name: string
}

/** A stage in the list and on the map */
export type StageSummary = StageRef & {
  route_nr: string
  route_name: string
  level: Level
  km: number
  /** Hiking time in hours, start to end */
  time_h: number
  /** Metres up and down */
  ascent: number
  descent: number
  fitness: Grade
  technique: Grade
  bbox: BBox
  /** The stage's highest point, m (null if unknown): above the sea of fog or not */
  top_m: number | null
  /** Both trail ends, WGS84: the snow depth there */
  ends: LonLat[]
  /** Straight line from the chosen start station to the nearer end, km; null without a station */
  station_km: number | null
  /** Precomputed public transport (personal bundle only, else null): each way, and the whole day, in hours */
  travel_h: number | null
  day_h: number | null
  travel_day: DayTravel['day'] | null
  /** The canton its start is in (its end's when the start is abroad), e.g. "BE"; null when both ends are abroad */
  canton: string | null
}

/** One stage in full, for its panel */
/** A leg of a stage that isn't walked: a boat, a rack railway or funicular, a cable car, a bus */
export type StageLeg = { from_m: number; to_m: number; mode: 'boat' | 'rail' | 'cable_car' | 'bus' }

export type StageDetail = StageRef & {
  km: number
  ascent: number
  descent: number
  time_h: number
  /** Walked from its end to its start (direction.ts): the rest is as walked */
  swapped?: boolean
  /** Hiking time the other way round */
  time_back_h: number
  fitness: Grade
  technique: Grade
  /** The stage on schweizmobil.ch; null for a cantonal winter trail, which has no page there */
  url: string | null
  /** `number`: the one to show (a cantonal winter trail may have none); `nr` is the id */
  route: { nr: string; number: string | null; name: string; level: Level; stage_count: number; url: string | null }
  prev: StageRef | null
  next: StageRef | null
  bbox: BBox
  /** Trail ends, WGS84 [lon, lat] */
  start: [lon: number, lat: number]
  end: [lon: number, lat: number]
  profile: Profile
  /** Its legs not walked (metres along it, as the profile), in order; missing in older bundles */
  legs?: StageLeg[]
  /** Precomputed travel per reference day (personal bundle); empty without it */
  travel: DayTravel[]
  /** The line in LV95 metres, simplified: for the photo search */
  line: XY[]
  /** WGS84 boxes covering the line (north, west, south, east), for Wikimedia's geosearch */
  photo_boxes: [north: number, west: number, south: number, east: number][]
}

/** A route with its stages in order */
export type RouteDetail = {
  nr: string
  number: string | null
  name: string
  level: Level
  km: number
  bbox: BBox
  stages: (StageRef & { km: number; time_h: number })[]
}

// --- The files as the bundle stores them ---

/** stages.json: one row per stage, the summary plus what the browser works out from (both ends, forecast point) */
export type StageRow = Omit<StageSummary, 'station_km' | 'travel_h' | 'day_h' | 'travel_day' | 'canton'> & StagePoint & {
  canton?: string | null // missing in a bundle from before the cantons (data/export/cantons.py)
}
/** stages/<id>.json */
export type StageFile = Omit<StageDetail, 'travel'> & { travel?: DayTravel[] }
