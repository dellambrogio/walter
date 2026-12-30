// What comes out of Wikimedia Commons: openly licensed, geotagged photos near a stage

/** One photo, with everything needed to credit it */
export type Photo = {
  /** File name without "File:" and extension */
  title: string
  /** Image URLs, 800 px and 1600 px wide */
  thumb: string
  large: string
  /** The Commons file page: credits, full resolution */
  page: string
  /** Where it was taken, WGS84 */
  lon: number
  lat: number
  /** Plain text (Commons stores HTML); "unknown" if missing */
  author: string
  /** Short licence name, e.g. "CC BY-SA 4.0" */
  licence: string
  licence_url: string | null
  /** Plain text, at most 200 characters */
  description: string
  /** Along the stage: 0 = start, 1 = end (0 for a place's photos) */
  position: number
  /** From the trail, at most 500 m; for a place's photos from the place, at most 150 m */
  distance_m: number
}
