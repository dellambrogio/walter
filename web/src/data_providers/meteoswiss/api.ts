// The MeteoSwiss forecast (fetched by the browser, see source.ts), worked out per stage, per drawn line, or
// per forecast point for the map

import { stageRows } from '../swissmobility/api'
import { toLv95, toWgs84 } from '../swisstopo/geo'
import type { TrailRoute } from '../swisstopo/types'
import { forecast } from './source'
import type { LineWeather, Weather, WeatherPoints } from './types'
import { countryWeather, lineWeather, stagePoints, stageWeather } from './weather'

export type * from './types'

/** Every stage's forecast, from its nearest forecast point */
export async function fetchWeather(signal?: AbortSignal): Promise<Weather> {
  const [file, rows] = await Promise.all([forecast(), stageRows(signal)])
  return stageWeather(file, rows)
}

/** The forecast for any line, e.g. one of My Hikes while it's drawn */
export async function fetchLineWeather(coordinates: TrailRoute['geometry']['coordinates'], signal?: AbortSignal): Promise<LineWeather> {
  const file = await forecast()
  signal?.throwIfAborted()
  const line = coordinates.map(([lon, lat, z]) => [...toLv95([lon, lat]), z] as [number, number, number])
  const weather = lineWeather(file, line)
  if (!weather) throw new Error('no forecast')
  return weather
}

/** The forecast for many lines at once (LV95 metres with heights), by their ids: as fetchLineWeather's for each */
export async function fetchLinesWeather(lines: ReadonlyMap<string, [number, number, number][]>): Promise<Weather> {
  const file = await forecast()
  const stages: Weather['stages'] = {}
  for (const [id, line] of lines) {
    const found = lineWeather(file, line)
    if (found) stages[id] = found.weather
  }
  return { run: file.run, dates: file.dates, stages }
}

/** The forecast points the stages use, for the weather symbols on the map */
export async function fetchWeatherPoints(signal?: AbortSignal): Promise<WeatherPoints> {
  const [file, rows] = await Promise.all([forecast(), stageRows(signal)])
  return stagePoints(file, rows, toWgs84)
}

/** The forecast in a few places all over the country, for a small map of a day's weather */
export async function fetchCountryWeather(): Promise<WeatherPoints> {
  return countryWeather(await forecast(), toLv95)
}

/** A stage's or line's forecast hour by hour (from the static bundle) */
export { dayHours, daySummary, fetchHours, freezing, HIKING } from './hours'

/** The MeteoSwiss weather cameras, for the webcams layer; webcamImage links to a camera's latest panorama, webcamTaken says when it was taken */
export { loadWebcams as fetchWebcams, webcamImage, webcamTaken } from './webcams'

/** Fresh snow in the 24 hours to 07:00, measured at the stations */
export { loadFreshSnow as fetchFreshSnow } from './freshSnow'
/** Snow depth measured at the stations, and the model's (from the static bundle), for the snow layer */
export { fetchSnowGrid, fetchSnowIndex, hikeSnow, lineSnow, snowOnWay, snowAt, loadSnow as fetchSnow, snowDay, snowWhen } from './snow'

/** The wind and the peak gusts (ICON-CH1, then ICON-CH2, from the static bundle): the index, an hour's grid, a point's and a trail's
 *  wind, the map's note */
export { compass, fetchWindDay, fetchWindGrid, fetchWindIndex, trailWind, windAt, windDay, windHour, windLegend, windSource } from './wind'
export type { WindLegend } from './wind'

/** Rain, snowfall, cloud cover and thunderstorms (ICON-CH1, then ICON-CH2, from the static bundle): the index, an hour's
 *  grid, what a point has, the map's note */
export { fetchCloudsGrid, fetchCloudsIndex, cloudsAt, cloudsCell, cloudsDay, cloudsHour, cloudsLegend, cloudsSky, cloudsSource, cloudsWords } from './clouds'
export type { CloudsLegend } from './clouds'

/** The sea of fog (ICON-CH1, then ICON-CH2, from the static bundle): the index, an hour's grid, what a point has, the map's note */
export { aboveFog, edgeCells, deckAt, fetchDeckGrid, fetchFogIndex, fetchFogGrid, fogAt, fogDays, fogHour, fogHours, fogLegend, fogNear, fogSource, gridEdge, FOG_HOUR, FOG_OVERCAST } from './fog'
export type { FogLegend } from './fog'
