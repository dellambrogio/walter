// What comes out of OpenStreetMap: the Swiss Alpine Club's huts and bivouacs (sac_huts.geojson)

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
