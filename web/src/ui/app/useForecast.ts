// MeteoSwiss's forecasts for the hiking day: the weather, the fog, the snow depth and the sunshine, on the map and in the
// filters. The wind's and the clouds' are in ../map/useWind.ts and useClouds.ts
import { useEffect, useMemo, useState } from 'react'
import { aboveFog, fetchDeckGrid, fetchFogGrid, fetchFogIndex, fetchSnowGrid, fetchSnowIndex, fetchWeather, fetchWeatherPoints, fogDays, fogHour, snowDay, type FogGrid, type FogIndex, type SnowGrid, type SnowIndex, type Weather, type WeatherPoints } from '../../data_providers/meteoswiss/api'
import type { SunSpots } from '../../layers/sunSpots'
import { isOn, type Activity } from '../activities/activities'
import { unavailableLayers } from '../dock/forecastDays'
import type { useClouds } from '../map/useClouds'
import { useCloudsSky } from '../map/useCloudsSky'
import type { useWind } from '../map/useWind'
import { isOpen, type Filters, type LayerTests } from '../search/filters'
import { todayIso } from '../shared/dates'
import { sunPosition, SWISS_MIDDLE } from '../shared/sun'
import type { DaySnow } from '../route/dayCheck'
import { snowOf } from '../search/useDayTests'
import { fetchWays, type WaysFile } from '../../data_providers/ways'

interface Options {
  activity: Activity
  overlays: string[]
  filters: Filters
  /** The hour picked, in minutes; null: none */
  lightTime: number | null
  /** A stage or one of My Hikes is open: its card needs the fog's grid, its day's warning the snow's */
  stageOpen: boolean
  wind: ReturnType<typeof useWind>
  clouds: ReturnType<typeof useClouds>
}

export type Forecast = ReturnType<typeof useForecast>

export function useForecast({ activity, overlays, filters, lightTime, stageOpen, wind, clouds }: Options) {
  const [weather, setWeather] = useState<Weather | null>(null)
  const [weatherPoints, setWeatherPoints] = useState<WeatherPoints | null>(null)
  const [fogIndex, setFogIndex] = useState<FogIndex | null | undefined>(undefined) // null: none in the bundle
  const [snowIndex, setSnowIndex] = useState<SnowIndex | null | undefined>(undefined) // the model's; null: none in the bundle
  const showSnow = overlays.includes('snow')
  const snowInActivity = isOn(activity, 'snow') // the calendar marks the snow model's days, the layer on or not
  const showSunlight = overlays.includes('sunlight')
  const showWeather = overlays.includes('weather')
  useEffect(() => {
    const controller = new AbortController()
    fetchWeather(controller.signal)
      .then(setWeather)
      .catch(() => {}) // optional: without it there is no weather filter or forecast
    return () => controller.abort()
  }, [])
  // The snow depth model's, for the hiking day
  useEffect(() => {
    if ((showSnow || snowInActivity || stageOpen) && snowIndex === undefined) fetchSnowIndex().then(setSnowIndex)
  }, [showSnow, snowInActivity, stageOpen, snowIndex])
  // And the weather points
  useEffect(() => {
    if (!showWeather || weatherPoints) return
    const controller = new AbortController()
    fetchWeatherPoints(controller.signal)
      .then(setWeatherPoints)
      .catch(() => {}) // the layer just stays empty
    return () => controller.abort()
  }, [showWeather, weatherPoints])
  // The map shows the weather filter's day, or today until one is picked
  const weatherDate = weatherPoints
    ? (weatherPoints.dates.includes(filters.wxDay) ? filters.wxDay : weatherPoints.dates[0] ?? null)
    : null
  const weatherModel = useCloudsSky({ on: showWeather, day: weatherDate, lightTime })

  // And the fog forecast: the hour shown for the weather filter's day
  const showFog = overlays.includes('fog')
  const fogInActivity = isOn(activity, 'fog') // the calendar marks the fog forecast's days, the layer on or not
  useEffect(() => {
    if ((showFog || fogInActivity || showSunlight) && fogIndex === undefined) fetchFogIndex().then(setFogIndex)
  }, [showFog, fogInActivity, showSunlight, fogIndex])
  // the hiking day's (today when none is picked, as the dock's light), at the hour of the dock's light when one is
  // picked (the nearest the forecast has), else the day's usual hour
  const fogDay = filters.wxDay || todayIso()
  const fogDates = useMemo(() => (fogIndex ? fogDays(fogIndex) : undefined), [fogIndex])
  const fogShown = fogIndex ? fogHour(fogIndex, fogDay, lightTime === null ? undefined : Math.floor(lightTime / 60)) : null
  // The layers with no forecast for the hiking day: greyed out in the Layers drawer and the dock's Weather folder.
  // The Weather layer without a day picked shows its first
  const unavailable = useMemo(
    () => unavailableLayers({
      weather: filters.wxDay ? weather?.dates : undefined,
      fog: fogIndex && fogDays(fogIndex),
      wind: wind.index && wind.index.days.filter((d) => d.hours.length).map((d) => d.day),
      clouds: clouds.index && clouds.index.days.filter((d) => d.hours.length).map((d) => d.day),
      sunlight: clouds.index && clouds.index.days.filter((d) => d.hours.length).map((d) => d.day),
    }, filters.wxDay || todayIso()),
    [filters.wxDay, weather, fogIndex, wind.index, clouds.index],
  )
  // The Fog filter: the hour's grid, while the layer is on and the filter picked
  const [fogGrid, setFogGrid] = useState<{ file: string; grid: FogGrid; deck: FogGrid | null } | null>(null)
  // for the Above fog filter, and for an open stage's small card on a phone (RoutePanel: in fog)
  const fogWanted = showFog && (filters.fog || stageOpen) && fogIndex && fogShown ? fogShown : null
  useEffect(() => {
    if (!fogWanted || !fogIndex) return
    let live = true
    const deck = fetchDeckGrid(fogIndex, fogWanted)?.catch(() => null) ?? Promise.resolve(null) // none: overcast is never above
    Promise.all([fetchFogGrid(fogIndex, fogWanted), deck])
      .then(([grid, clouds]) => live && setFogGrid({ file: fogWanted.file, grid, deck: clouds }))
      .catch(() => {}) // no grid, no fog filter
    return () => {
      live = false
    }
  }, [fogIndex, fogWanted])
  const fogGridNow = fogWanted && fogGrid?.file === fogWanted.file ? fogGrid : null
  // The Sunlight layer: the clouds' hour, the fog's at the same time (the peaks above it in the sun) and the sun's
  // altitude then (at the time picked, else the forecast's hour)
  const sunSpots = useMemo<SunSpots | null>(() => {
    if (!showSunlight || !clouds.index || !clouds.hour) return null
    const at = clouds.hour.time
    const fogAtHour = fogIndex?.hours.find((h) => h.time === at) ?? null
    const minutes = lightTime ?? clouds.hour.hour * 60
    const { altitude } = sunPosition(clouds.day, minutes, SWISS_MIDDLE.lat, SWISS_MIDDLE.lon)
    return { clouds: clouds.index, cloudsHour: clouds.hour, fog: fogAtHour ? fogIndex! : null, fogHour: fogAtHour, altitude }
  }, [showSunlight, clouds.index, clouds.hour, clouds.day, fogIndex, lightTime])
  // The Snow filter: the model's day, the same way
  const [snowGrid, setSnowGrid] = useState<{ file: string; grid: SnowGrid | null } | null>(null) // grid null: it couldn't be loaded
  const snowShown = snowIndex ? snowDay(snowIndex, filters.wxDay || todayIso()) : null // no day picked: today
  // for the Snow filter, and, the layer on or not, for an open hike's warning (route/dayCheck.ts)
  const snowFiltered = showSnow && !isOpen('snow', filters.snow)
  const snowWanted = (snowFiltered || stageOpen) && snowShown ? snowShown : null
  useEffect(() => {
    if (!snowWanted || !snowIndex) return
    let live = true
    fetchSnowGrid(snowIndex, snowWanted)
      .then((grid) => live && setSnowGrid({ file: snowWanted.file, grid }))
      .catch(() => live && setSnowGrid({ file: snowWanted.file, grid: null })) // no grid, no snow filter
    return () => {
      live = false
    }
  }, [snowIndex, snowWanted])
  const snowGridNow = snowWanted && snowGrid?.file === snowWanted.file ? snowGrid.grid : null
  const snowMissing = snowIndex === null || (!!snowIndex && !snowShown) || (!!snowWanted && snowGrid?.file === snowWanted.file && !snowGrid.grid)
  const daySnow = useMemo<DaySnow | 'none' | null>(
    () => (snowMissing ? 'none' : snowGridNow && snowShown ? { day: snowShown.day, grid: snowGridNow } : null),
    [snowMissing, snowGridNow, snowShown],
  )
  // The filter looks along each hike's rough line, as Best for this day; null: no lines in the bundle, so at its ends and middle
  const [ways, setWays] = useState<WaysFile | null | undefined>(undefined)
  useEffect(() => {
    if (snowFiltered && ways === undefined) fetchWays().then(setWays)
  }, [snowFiltered, ways])
  const layerTests = useMemo<LayerTests>(
    () => ({
      fog: fogGridNow ? (s) => aboveFog(fogGridNow.grid, s.bbox, s.top_m, fogGridNow.deck) : undefined,
      snow: snowFiltered && snowGridNow && ways !== undefined ? snowOf(snowGridNow, ways) : undefined,
    }),
    [fogGridNow, snowGridNow, snowFiltered, ways],
  )

  return {
    weather, weatherPoints, weatherDate, weatherModel, showWeather,
    fogIndex, fogDay, fogDates, fogShown, fogInActivity, showFog,
    snowIndex, snowShown, snowInActivity, showSnow, daySnow,
    sunSpots, unavailable, layerTests,
  }
}
