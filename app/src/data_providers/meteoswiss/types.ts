// What comes out of the MeteoSwiss local forecast (open data, "Source: MeteoSwiss"), condensed every 3 hours
// into weather.json by data/weather/digest.py

import type { XY } from '../swisstopo/types'

/** One day's forecast; any value null where MeteoSwiss has none */
export type DayWeather = {
  /** Hours of sunshine */
  sun_h: number | null
  /** Rain and snow, mm */
  precip_mm: number | null
  /** °C, at the hike's highest point (coldest night up there) */
  tmin: number | null
  /** °C, at its lowest point (warmest it gets on the way) */
  tmax: number | null
  /** Lowest freezing level between 08:00 and 18:00, metres above sea level */
  zero_m: number | null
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

/** The same for one line, e.g. a planned hike */
export type LineWeather = { run: string; dates: string[]; weather: StageWeather }

/** A forecast point for the weather symbols on the map; temperatures at the point's own height */
export type PointWeather = { name: string; height_m: number; lon: number; lat: number; days: (DayWeather | null)[] }
export type WeatherPoints = { run: string; dates: string[]; points: PointWeather[] }

// --- weather.json as data/weather/digest.py writes it ---

/** The values of a day in the order of `fields`: [sun_h, precip_mm, tmin, tmax, zero_m] at the point's height */
export type ForecastDay = [sun_h: number | null, precip_mm: number | null, tmin: number | null, tmax: number | null, zero_m: number | null]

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

/** weather.json */
export type ForecastFile = { run: string; dates: string[]; fields: string[]; points: ForecastPoint[] }

/** Which forecast point a stage uses (nearest to its line), and its highest and lowest point: in stages.json */
export type StagePoint = {
  id: string
  wx: { kind: number; point: number; top_m: number; low_m: number }
  /** Both trail ends, LV95 */
  ends: XY[]
}
