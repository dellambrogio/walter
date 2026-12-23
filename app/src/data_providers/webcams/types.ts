// The cameras of the webcam crawl (data/webcam, `just webcams`), as the static bundle has them (webcams.geojson)

/**
 * A crawled camera. `kind` says what the app can show:
 * - `image`: `image` is its latest picture (a URL that stays the same and is renewed);
 * - `roundshot`: `cam` is its Roundshot id, or `<name>.roundshot.com/cams/<number>`: its latest panorama, as
 *   MeteoSwiss's cameras (webcamImage);
 * - anything else (`roundshot-page`, `feratel`, `panomax`, `youtube`, `yellow`, `page`): only a link, `page`.
 */
export type CrawledWebcamProperties = {
  id: string
  name: string
  kind: string
  cam: string | null
  image: string | null
  /** the zoom the map shows it from, and 0 for the best camera (data/webcam/levels.py); not in an older bundle */
  level?: number
  rank?: number
  /** the camera's page or viewer, where a click leads */
  page: string
  /** whose camera it is (its page's host), for the credit */
  host: string
}
export type CrawledWebcamCollection = GeoJSON.FeatureCollection<GeoJSON.Point, CrawledWebcamProperties> & {
  /** the level and rank of MeteoSwiss's cameras, by station; not in an older bundle */
  meteoswiss?: Record<string, [level: number, rank: number]>
}
