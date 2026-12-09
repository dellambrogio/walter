// What comes out of Switzerland Tourism's open data for a SchweizMobil stage (myswitzerland.json in the bundle)

/** A stage's description and, when it has a copyright holder, its photo */
export type StageInfo = {
  /** Plain text, English; CC BY-SA 4.0, source SchweizMobil */
  text: string
  /** The stage on myswitzerland.com */
  url: string | null
  /** Only photos with a copyright holder (the terms forbid using the others) */
  image: { url: string; credit: string } | null
}

// Cross-country skiing (data/export/xc_centres.py): SchweizMobil's cross-country routes, from Switzerland Tourism's
// open data, and the centres made from their starts and OpenStreetMap (xc_centres.json, xc_routes.json)

/** One of SchweizMobil's cross-country routes */
export type XcRoute = {
  /** SchweizMobil's number: what its status is asked by */
  number?: string
  name: string
  /** Its page on schweizmobil.ch and on myswitzerland.com */
  schweizmobil?: string
  myswitzerland?: string
}

/** What a centre has within 1 km (OpenStreetMap): somewhere to eat, toilets, parking, showers or changing rooms */
export type CentreService = 'food' | 'toilets' | 'parking' | 'changing'

/** A cross-country skiing centre: where routes start, or an OSM Langlaufzentrum */
export type XcCentre = {
  id: string
  name: string
  point: [lon: number, lat: number]
  /** Walter's ski trails starting or passing within 1.5 km */
  trails: string[]
  /** The routes starting there */
  routes: XcRoute[]
  /** Ski rental within 1 km: their names (or what they are) */
  rental?: string[]
  services?: CentreService[]
  /** The nearest station, and the walk from it (straight line × 1.3 at 4 km/h) */
  stop?: { name: string; walk_min: number }
  /** The nearest webcam within 5 km (the bundle's webcams) */
  webcam?: { id: string; name?: string; page?: string }
  website?: string
  operator?: string
}
