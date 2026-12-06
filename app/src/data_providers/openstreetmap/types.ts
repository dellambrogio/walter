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
  | 'hotels' | 'guesthouses' | 'camping' | 'bikerental' | 'swimming' | 'sights'

/** A place; what isn't known is left out */
export type PlaceProperties = {
  name?: string // e.g. "Mischabelhütte"
  height_m?: number
  detail?: string // e.g. "Mountain hut, 120 beds", "Picnic site with fireplace", "Hotel, 3 stars", "B&B", "Lido"; none for water and viewpoints
  url?: string // its website
  description?: string // OSM's description, at most 240 characters
  wikipedia?: string // its Wikipedia article (URL)
  commons?: string // a photo of it on Wikimedia Commons, "File:…"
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

/** The other sports with ways of their own, one file each (sports/{sport}.geojson): cross-country ski trails, sledge runs */
export type SportKind = 'xcski' | 'sledging'

export type SportFeature = {
  type: 'Feature'
  geometry: { type: 'LineString'; coordinates: [lon: number, lat: number][] }
  properties: { name?: string; detail?: string } // detail: e.g. "classic and skating, easy" (ski), "medium" (sledge)
}

export type SportCollection = { type: 'FeatureCollection'; features: SportFeature[] }
