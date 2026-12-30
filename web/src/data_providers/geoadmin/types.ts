// What comes out of the geo.admin.ch API: the closures and detours of the hiking trails and SchweizMobil's other routes

/** A closed trail or route, or the detour around one, as the cantons report it to SchweizMobil (in English) */
export type Closure = {
  kind: 'closure' | 'detour'
  route?: true // of a cycling, mountain bike or skating route, not a hiking trail
  title: string // where: "Taminaschlucht"
  reason: string | null // "Rockfall", "Other"…
  duration: string | null // "01.12.2026 – 30.04.2027", "until further notice"
  description: string | null
  provider: string | null // who reported it: "SwitzerlandMobility / Cantonal office"
  url: string | null // more information, often the canton's page
  file: string | null // a document (PDF) about it
}

/** A closure with its line (lon, lat): the closed trail, or the way around it */
export type ClosureLine = Closure & { line: [number, number][] }

/** A place found by name: a town, a canton or district, a village, a peak or pass, a valley, a landscape, a lake */
export type Place = {
  id: string
  name: string // "Säntis", "Oberengadin", "Zermatt"
  kind: string // what it is, for the list: "Peak", "Pass", "Municipality", "Landscape", "Lake"…
  where: string | null // its canton and municipality: "AI · Schwende-Rüte"
  center: [lon: number, lat: number]
  bbox: [west: number, south: number, east: number, north: number] | null // an area's extent; null for a point
}

/** A wildlife rest zone or game reserve polygon from FOEN (`ch.bafu.wrz-wildruhezonen_portal`) */
export type WildlifeArea = {
  id: number
  name: string | null
  /** One or more polygons, each an array of rings (outer ring first, optional hole rings after) */
  polygons: [lon: number, lat: number][][][]
  bbox: [west: number, south: number, east: number, north: number]
}
