// What comes out of the MeteoSwiss local forecast (open data, "Source: MeteoSwiss"), read by the browser
// straight from MeteoSwiss's files (source.ts)

import type { XY } from '../swisstopo/types'

/** One day's forecast; any value null where MeteoSwiss has none */
export type DayWeather = {
  /** MeteoSwiss's daily weather pictogram number (daytime), e.g. 1 sunny, 4 overcast; we draw our own icons */
  symbol: number | null
  /** Rain and snow, mm */
  precip_mm: number | null
  /** °C, at the hike's highest point (coldest night up there) */
  tmin: number | null
  /** °C, at its lowest point (warmest it gets on the way) */
  tmax: number | null
}

/** The forecast for one stage or hike, from its nearest forecast point */
export type StageWeather = {
  /** Forecast point name and height */
  point: string
  point_m: number
  /** The hike's highest and lowest point, metres: what the temperatures are shifted to */
  top_m: number
  low_m: number
  /** One entry per date of the forecast (see `dates`); null for a missing day */
  days: (DayWeather | null)[]
}

/** The forecast for every stage */
export type Weather = {
  /** When MeteoSwiss computed it, ISO timestamp */
  run: string
  /** "YYYY-MM-DD", local days, today first (9 days) */
  dates: string[]
  /** By stage id */
  stages: Record<string, StageWeather>
}

/** The same for one line, e.g. one of My Hikes */
export type LineWeather = { run: string; dates: string[]; weather: StageWeather }

/** A forecast point for the weather symbols on the map; temperatures at the point's own height */
export type PointWeather = { name: string; height_m: number; lon: number; lat: number; days: (DayWeather | null)[] }
export type WeatherPoints = { run: string; dates: string[]; points: PointWeather[] }

// --- The forecast as source.ts condenses MeteoSwiss's files (and caches it in the browser) ---

/** The values of a day at the point's own height */
export type ForecastDay = [symbol: number | null, precip_mm: number | null, tmin: number | null, tmax: number | null]

/** One MeteoSwiss forecast point (station, postcode centre or mountain point) */
export type ForecastPoint = {
  /** Point type and id: together they identify the point */
  kind: number
  id: number
  name: string
  height_m: number
  /** LV95 metres */
  x: number
  y: number
  days: (ForecastDay | null)[]
}

/** Every forecast point; `dates` are local days from today, `run` when MeteoSwiss computed it */
export type ForecastFile = { run: string; dates: string[]; points: ForecastPoint[] }

/** Which forecast point a stage uses (nearest to its line), and its highest and lowest point: in stages.json */
export type StagePoint = {
  id: string
  wx: { kind: number; point: number; top_m: number; low_m: number }
  /** Both trail ends, LV95 */
  ends: XY[]
}

// --- The weather cameras (webcams.ts) ---

/** A MeteoSwiss weather camera: its 3-letter station code, name, height, and its Roundshot camera */
export type WebcamProperties = {
  id: string
  name: string
  height_m: number | null
  /** The Roundshot camera id: backend.roundshot.com/cams/<cam>/thumbnail (or /default) is its latest panorama */
  cam: string
}
export type WebcamFeature = GeoJSON.Feature<GeoJSON.Point, WebcamProperties>
export type WebcamCollection = GeoJSON.FeatureCollection<GeoJSON.Point, WebcamProperties>
