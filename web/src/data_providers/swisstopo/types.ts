// What comes out of swisstopo data: coordinates, the trail router's routes, and the lifts (swissTLM3D)

/** WGS84 longitude, latitude in degrees (what the map and most web services use) */
export type LonLat = [lon: number, lat: number]
/** Swiss LV95 (CH1903+) coordinates in metres: east ~2.48-2.84 million, north ~1.07-1.30 million */
export type XY = [east: number, north: number]
/** WGS84 box: west, south, east, north in degrees */
export type BBox = [west: number, south: number, east: number, north: number]

/** An elevation profile: heights in metres every `step_m` metres along the line, start to end */
export type Profile = { step_m: number; elevations: number[] }

/** A hike routed in the browser on the swissTLM3D hiking trails (and the streets near its points), through the clicked points */
export type TrailRoute = {
  /** The clicked points, moved onto the nearest trail or street (at a junction when they are within a metre of it) */
  waypoints: LonLat[]
  /** The path along the trails, each point with its height in metres */
  geometry: { type: 'LineString'; coordinates: [lon: number, lat: number, height_m: number][] }
  km: number
  /** Of them, on the streets and roads off the hiking trails (missing in routes from before the streets) */
  street_km?: number
  /** Metres up and down in total */
  ascent: number
  descent: number
  /** Hiking time in hours by the Swiss rule (DIN 33466), without breaks */
  time_h: number
  bbox: BBox
  profile: Profile
}

/** Lift kinds in swissTLM3D (TLM_UEBRIGE_BAHN); 'lift' is a vertical lift, drawn as a dot */
export type LiftKind = 'cable_car' | 'gondola' | 'chairlift' | 'lift'
export type LiftProperties = {
  id: number
  kind: LiftKind
  name: string | null
  /** Heights of the valley and the top station, metres above sea level */
  bottom_m: number
  top_m: number
  length_m: number
  /** Its website (OpenStreetMap, Wikidata), if known */
  website?: string | null
  /** Its stops in the public timetable, bottom then top, as sbb.ch takes them ("Name_I8501583~Name_I8531040") */
  sbb_stops?: string | null
}
/** One lift as a GeoJSON line from station to station, the cable height as third coordinate */
export type LiftFeature = {
  type: 'Feature'
  geometry: { type: 'LineString'; coordinates: [lon: number, lat: number, height_m: number][] }
  properties: LiftProperties
}
/** lifts.geojson of the static bundle */
export type LiftCollection = { type: 'FeatureCollection'; features: LiftFeature[] }
