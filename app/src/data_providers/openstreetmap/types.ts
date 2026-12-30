// What comes out of OpenStreetMap: the Swiss Alpine Club's huts and bivouacs (sac_huts.geojson), the places along
// the way (places/), the peaks (peaks.json) and the other sports' ways (sports/)

export type HutProperties = {
  id: string // the OpenStreetMap element, e.g. "way/443455690"
  name: string // e.g. "Blüemlisalphütte SAC"
  kind: 'hut' | 'bivouac'
  height_m: number | null
  section: string | null // the SAC section that runs it, e.g. "SAC Pilatus"; null when OSM only says "SAC"
  beds: number | null
  url: string | null // its website
  booking: string | null // its booking page, mostly hut-reservation.org
}

/** One SAC hut or bivouac */
export type HutFeature = {
  type: 'Feature'
  geometry: { type: 'Point'; coordinates: [lon: number, lat: number] }
  properties: HutProperties
}

export type HutCollection = { type: 'FeatureCollection'; features: HutFeature[] }

/** The kinds of places along the way, one file each (places/{kind}.geojson): the outdoors ones, then accommodation
 *  and services */
export type PlaceKind =
  | 'mountainhuts' | 'water' | 'viewpoints' | 'picnic' | 'shelters'
  | 'hotels' | 'guesthouses' | 'camping' | 'bikerental' | 'skirental' | 'swimming' | 'sights' | 'toilets'
  | 'restaurants'

/** A place; what isn't known is left out */
export type PlaceProperties = {
  name?: string // e.g. "Mischabelhütte"
  name_from?: 'swisstopo' // a viewpoint OpenStreetMap has no name for: what swisstopo calls the place, or "Viewpoint near …"
  height_m?: number
  detail?: string // e.g. "Mountain hut, 120 beds", "Picnic site with fireplace", "Hotel, 3 stars", "B&B", "Lido"; none for water and viewpoints
  hours?: string // a mountain restaurant's opening hours, e.g. "Jun–Oct: Tue–Sun 09:00–17:00"
  url?: string // its website
  description?: string // OSM's description, at most 240 characters
  wikipedia?: string // its Wikipedia article (URL)
  commons?: string // a photo of it on Wikimedia Commons, "File:…"
  level?: number // a viewpoint's: the zoom it shows from (data/viewpoint)
  facing?: number // a viewpoint's best view, degrees from north: where its panorama opens
  rank?: number // a viewpoint's place in the order of their scores, 0 the best: no two have the same
}

/** A place picked on the map: its kind, what's known of it and where it is */
export type PlacePick = { kind: PlaceKind; place: PlaceProperties; lon: number; lat: number }

export type PlaceFeature = {
  type: 'Feature'
  geometry: { type: 'Point'; coordinates: [lon: number, lat: number] }
  properties: PlaceProperties
}

export type PlaceCollection = { type: 'FeatureCollection'; features: PlaceFeature[] }

/** A named peak with a height: [lon, lat, height in metres, name as mapped], e.g. [8.00547, 46.57763, 3970, "Eiger"] */
export type Peak = [lon: number, lat: number, height_m: number, name: string]

/** The other sports with ways of their own, one file each (sports/{sport}.geojson): cross-country ski trails, sledge runs, and
 *  SchweizMobil's cycling, mountain bike and skating routes (from geo.admin.ch, data/export/schweizmobil_routes.py) */
export type SportKind = 'xcski' | 'sledging' | 'cycling' | 'mtb' | 'skating'

export type SportFeature = {
  type: 'Feature'
  geometry: { type: 'LineString'; coordinates: [lon: number, lat: number][] } | { type: 'MultiLineString'; coordinates: [lon: number, lat: number][][] }
  // A stretch of SchweizMobil's has only the routes on it ("1 Rhone-Route", one per line, national first) and what it is when not
  // paved, one at most: unpaved, a single trail, or what it's travelled by ("cable car")
  properties: { name?: string; detail?: string; trail?: string; routes?: string; unpaved?: true; singletrail?: true; transport?: string } // detail: e.g. "classic and skating, easy" (ski), "medium" (sledge); trail: the trail a click opens (TrailRow.id)
}

export type SportCollection = { type: 'FeatureCollection'; features: SportFeature[] }

/** SchweizMobil's routes on wheels */
export type RideKind = Extract<SportKind, 'cycling' | 'mtb' | 'skating'>

export type RideFacts = { from: string; to: string; km: number; ascent: number; descent: number }
export type RideLevel = 'easy' | 'medium' | 'difficult'
/** What a way is: a single trail and transport (a bus, train or lift) whatever their surface */
export type RideWay = 'paved' | 'unpaved' | 'singletrail' | 'transport' | 'unknown'
/** How busy the road is, by the vehicles a day on it: quiet under 1000, busy from 5000. small: a road or path too small for the
 *  traffic model; beside: a road next to the route, which may be on a path of its own */
export type RideTraffic = 'quiet' | 'moderate' | 'busy' | 'small' | 'beside' | 'transport'
/** From a route's or stage's line, start to end, by bus, train or lift too */
export type RideAlong = {
  line: [lon: number, lat: number][] // simplified: a route's only for the profile's spot, a stage's for the map too
  profile: { step_m: number; elevations: number[] }
  surface: Partial<Record<RideWay, number>> // km of each
  ways: [way: RideWay, steps: number][] // along the profile, in its steps
  // Missing in data from before it; busiest: vehicles and lorries a day, both directions together
  traffic?: { km: Partial<Record<RideTraffic, number>>; runs: [traffic: RideTraffic, steps: number][]; busiest?: [vehicles: number, lorries: number] }
}
export type RideStage = RideFacts & RideAlong & { nr: number }
/** One of them, for its panel (rides/<RideKind>.<number>.json): its figures (the length without what's by bus, train or lift) and its
 *  stages (none for a route of one) as SchweizMobil gives them, each with its own way */
export type Ride = RideFacts & RideAlong & {
  name: string
  fitness: RideLevel
  technique?: RideLevel
  oneway?: true
  stages?: RideStage[]
}

// --- The ski trails and sledge runs as whole trails (winter_trails.json, winter_trails/<id>.json) ---

export type TrailKind = 'ski' | 'sledge'
export type TrailStyle = 'classic' | 'skating' | 'both' | 'backcountry'
export type TrailGrade = 'easy' | 'medium' | 'difficult'
/** line: one path (a profile, ascent and descent); loop: one path back to its start; network: branches (no profile) */
export type TrailShape = 'line' | 'loop' | 'network'

/** A trail in the list, the filters and on the map (winter_trails.json) */
export type TrailRow = {
  /** r<OSM relation id> for a piste route, w<smallest way id> for joined pieces */
  id: string
  kind: TrailKind
  /** OSM's, else "Ski trails near <station>" / "Sledge run near <station>" */
  name: string
  shape: TrailShape
  km: number
  /** Skiing at 8-10 km/h plus the climb; a sledge run's walk up and ride down */
  time_h: number
  /** Metres up and down (a line or loop only) */
  ascent?: number
  descent?: number
  /** Its lowest and highest point, m (swissALTI3D) */
  low_m?: number
  top_m?: number
  /** Ski trails: how it's groomed */
  style?: TrailStyle
  difficulty?: TrailGrade
  lit: boolean
  oneway: boolean
  /** [west, south, east, north] */
  bbox: [number, number, number, number]
  /** Where a day there starts: the trail's point nearest the station, [lon, lat] */
  point: [lon: number, lat: number]
  /** Ski trails: points along it (about one per km, at most 30), where its wind is read */
  samples?: [lon: number, lat: number][]
}

/** One trail in full, for its panel (winter_trails/<id>.json) */
export type TrailDetail = TrailRow & {
  /** False when the name is made from the nearest station */
  named: boolean
  /** The station nearest the trail */
  stop?: string
  website?: string
  operator?: string
  /** The steepest slope over 100 m and the average one, % (a line or loop only) */
  steepest?: number
  slope?: number
  /** Heights every step_m along a line or loop */
  profile?: { step_m: number; elevations: number[] }
  /** A line or loop in order, else the network's pieces */
  geometry: { type: 'LineString'; coordinates: [number, number][] } | { type: 'MultiLineString'; coordinates: [number, number][][] }
}
