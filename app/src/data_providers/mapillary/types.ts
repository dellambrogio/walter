// What comes out of Mapillary: street-level photos taken on a stage's trail, looking along it

/** One photo, with everything needed to show and credit it */
export type StreetPhoto = {
  /** Mapillary's image id */
  id: string
  /** Image URLs, 1024 px and 2048 px wide (signed by Mapillary, valid about a month) */
  thumb: string
  large: string
  /** The photo on mapillary.com, in its viewer */
  page: string
  /** Where it was taken, WGS84 (Mapillary's corrected position where it has one, else the camera's GPS) */
  lon: number
  lat: number
  /** The way the camera faced, degrees clockwise from north */
  bearing: number
  /** When it was taken, ISO date (YYYY-MM-DD) */
  taken: string
  /** The Mapillary user who took it, or "unknown" */
  author: string
  /** Along the stage: 0 = start, 1 = end */
  position: number
  /** From the trail, at most 30 m */
  distance_m: number
}
