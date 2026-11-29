// The MeteoSwiss forecast, from weather.json (refreshed by the deploy workflow every 3 hours; not part of
// the data bundle), worked out per stage, per drawn line, or per forecast point for the map

import { getJson } from '../bundle'
import { stageRows } from '../swissmobility/api'
import { toLv95, toWgs84 } from '../swisstopo/geo'
import type { TrailRoute } from '../swisstopo/types'
import type { ForecastFile, LineWeather, Weather, WeatherPoints } from './types'
import { lineWeather, stagePoints, stageWeather } from './weather'

export type * from './types'

const forecast = (signal?: AbortSignal) => getJson<ForecastFile>('weather.json', signal)

/** Every stage's forecast, from its nearest forecast point */
export async function fetchWeather(signal?: AbortSignal): Promise<Weather> {
  const [file, rows] = await Promise.all([forecast(signal), stageRows(signal)])
  return stageWeather(file, rows)
}

/** The forecast for any line, e.g. a planned hike while it's drawn */
export async function fetchLineWeather(coordinates: TrailRoute['geometry']['coordinates'], signal?: AbortSignal): Promise<LineWeather> {
  const file = await forecast(signal)
  const line = coordinates.map(([lon, lat, z]) => [...toLv95([lon, lat]), z] as [number, number, number])
  const weather = lineWeather(file, line)
  if (!weather) throw new Error('no forecast')
  return weather
}

/** The forecast points the stages use, for the weather symbols on the map */
export async function fetchWeatherPoints(signal?: AbortSignal): Promise<WeatherPoints> {
  const [file, rows] = await Promise.all([forecast(signal), stageRows(signal)])
  return stagePoints(file, rows, toWgs84)
}
