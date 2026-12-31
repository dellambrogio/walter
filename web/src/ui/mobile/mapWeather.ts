// The day's weather and light on the map (WeatherPanel.tsx): the conditions picked, the mountains' shadows with them or alone, for a day and an hour of its own.
// Plan's day stays as it is, until a hike found this way is planned.

import { useEffect, useMemo, useState } from 'react'
import {
  cloudsDay, fetchFogIndex, fetchSnowIndex, fetchWeatherPoints, fogDays, fogHour, fogHours, snowDay, windDay,
  type FogIndex, type SnowIndex, type WeatherPoints,
} from '../../data_providers/meteoswiss/api'
import { hhmm } from '../../data_providers/sbb/clock'
import { fetchAvalanches } from '../../data_providers/slf/api'
import type { SunSpots } from '../../layers/sunSpots'
import { isOn, type Activity } from '../activities/activities'
import { useClouds } from '../map/useClouds'
import { useCloudsSky } from '../map/useCloudsSky'
import { useWind } from '../map/useWind'
import { nowHour, todayIso } from '../shared/dates'
import { sunPosition, SWISS_MIDDLE } from '../shared/sun'

export const CONDITIONS = ['weather', 'sunlight', 'clouds', 'fog', 'snow', 'freshsnow', 'avalanches', 'wind'] as const
export type Condition = (typeof CONDITIONS)[number]
/** Shorter than the layers' own */
export const NAMES: Partial<Record<Condition, string>> = { sunlight: 'Sun', snow: 'Snow' }
/** Those to choose from: fresh snow and avalanches only where the activity has them */
export const conditionsOf = (activity: Activity): Condition[] => CONDITIONS.filter((id) => (id !== 'freshsnow' && id !== 'avalanches') || isOn(activity, id))
/** minutes: the time picked; what's shown is the forecast's nearest */
export type MapWeatherChoice = { conditions: Condition[]; shadow: boolean; day: string; minutes: number; legend: boolean } // legend: shown

const DAYS = 6 // today and the forecast's five

/** Where it starts: the hiking day when the forecast can reach it, else today; now, or midday on another day */
export function firstChoice(hikingDay: string): MapWeatherChoice {
  const today = todayIso()
  const day = weatherDays(today).includes(hikingDay) ? hikingDay : today
  return { conditions: ['weather'], shadow: false, day, minutes: day === today ? nowHour() : 12 * 60, legend: true }
}

const KEY = 'walter.mobile.conditions'

/** As it was left, in this browser: a day gone by is as at first, and so is all of it with nothing picked */
export function readChoice(raw: string | null, hikingDay: string): MapWeatherChoice {
  const first = firstChoice(hikingDay)
  try {
    const kept = JSON.parse(raw ?? 'null') as Partial<MapWeatherChoice> | null
    const conditions = CONDITIONS.filter((id) => Array.isArray(kept?.conditions) && kept.conditions.includes(id))
    const shadow = kept?.shadow === true
    if (!kept || (!conditions.length && !shadow)) return first
    const when = typeof kept.day === 'string' && weatherDays(todayIso()).includes(kept.day) && typeof kept.minutes === 'number' ? { day: kept.day, minutes: kept.minutes } : { day: first.day, minutes: first.minutes }
    return { conditions, shadow, ...when, legend: kept.legend !== false }
  } catch {
    return first
  }
}

export function loadChoice(hikingDay: string): MapWeatherChoice {
  try {
    return readChoice(localStorage.getItem(KEY), hikingDay)
  } catch {
    return firstChoice(hikingDay) // storage blocked
  }
}

export function saveChoice(choice: MapWeatherChoice) {
  try {
    localStorage.setItem(KEY, JSON.stringify(choice))
  } catch {
    // storage blocked: it starts over each time
  }
}

/** The days to choose from */
export const weatherDays = (today: string): string[] =>
  Array.from({ length: DAYS }, (_, i) => new Date(Date.parse(`${today}T12:00:00Z`) + i * 86_400_000).toISOString().slice(0, 10))

/** The days an avalanche bulletin is for: today, and tomorrow once it's the evening's. An old danger level must never show for a later day */
export function bulletinDays(until: string | null, today: string): string[] {
  const last = until ? todayIso(new Date(until)) : today
  return weatherDays(today).filter((d) => d <= last)
}

/** The one of these hours nearest to a time (minutes); null: none */
export const nearestHour = (hours: number[], minutes: number): number | null =>
  hours.reduce<number | null>((best, h) => (best === null || Math.abs(h * 60 - minutes) < Math.abs(best * 60 - minutes) ? h : best), null)

/** The hours all these have, so that what's shown together is of the same time; an empty list doesn't count. With none in common, the first's */
export function commonHours(lists: number[][]): number[] {
  const some = lists.filter((l) => l.length)
  const common = (some[0] ?? []).filter((h) => some.every((l) => l.includes(h)))
  return common.length ? common : some[0] ?? []
}

/** The hours to pick from: the forecast's, the same whatever is on, so that switching a layer never moves the time. With Play they are six, as the days under them */
export const DAY_HOURS = [8, 10, 12, 14, 16]

/** "Fri 1" */
export const shortDay = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short' }) + ` ${Number(day.slice(8))}`

/** What the map shows and for when, with the panel hidden: "Fog · Fri 1, 10:00", "3 conditions · Today, 14:00", "Fog · Tue 5, no forecast" */
export function labelText({ conditions, shadow, day }: MapWeatherChoice, { overlays, loading, hour }: Pick<MapWeather, 'overlays' | 'loading' | 'hour'>, name: (id: Condition) => string, today: string): string {
  const drawn = conditions.filter((id) => overlays.includes(id))
  const none = !loading && !drawn.length && !shadow // picked, but nothing of it is on the map
  const names = [...(loading || none ? conditions : drawn).map(name), ...(shadow ? ['Shadow'] : [])]
  const what = names.length === 1 ? names[0] : names.length ? `${names.length} conditions` : 'Conditions'
  return `${what} · ${day === today ? 'Today' : shortDay(day)}${none ? ', no forecast' : hour === null ? '' : `, ${hhmm(hour * 60)}`}`
}

const NONE: Condition[] = []

/** choice null: off, nothing is loaded */
export function useMapWeather(choice: MapWeatherChoice | null, activity: Activity) {
  const { conditions = NONE, shadow = false, day = '', minutes = 0 } = choice ?? {}
  const is = (...ids: Condition[]) => ids.some((id) => conditions.includes(id))
  const [points, setPoints] = useState<WeatherPoints | null | undefined>(undefined) // undefined: not loaded (yet); null: none
  const [fogIndex, setFogIndex] = useState<FogIndex | null | undefined>(undefined)
  const [snowIndex, setSnowIndex] = useState<SnowIndex | null | undefined>(undefined)
  const [bulletin, setBulletin] = useState<string[] | null | undefined>(undefined) // the days the avalanche bulletin is for
  const wantsBulletin = is('avalanches') && !bulletin
  const wantsPoints = is('weather') && !points
  const wantsFog = is('fog', 'sunlight') && fogIndex === undefined
  const wantsSnow = is('snow') && snowIndex === undefined
  useEffect(() => {
    if (wantsPoints) fetchWeatherPoints().then(setPoints, () => setPoints(null))
  }, [wantsPoints])
  useEffect(() => {
    if (wantsFog) fetchFogIndex().then(setFogIndex, () => setFogIndex(null))
  }, [wantsFog])
  useEffect(() => {
    if (wantsSnow) fetchSnowIndex().then(setSnowIndex, () => setSnowIndex(null))
  }, [wantsSnow])
  useEffect(() => {
    if (!wantsBulletin) return
    fetchAvalanches().then((data) => setBulletin(bulletinDays(data.features.map((f) => f.properties.until).find(Boolean) ?? null, todayIso())), () => setBulletin(null))
  }, [wantsBulletin])
  // the hours come from the index, then the hour's grid
  const cloudy = is('clouds', 'sunlight')
  const clouds = useClouds({ layer: cloudy, activity: is('weather'), day, lightTime: minutes })
  const wind = useWind({ layer: is('wind'), activity: false, day, lightTime: minutes })

  const cloudHours = clouds.index ? cloudsDay(clouds.index, day)?.hours.map((h) => h.hour) ?? [] : []
  const forecastHours = [
    is('weather', 'clouds', 'sunlight') ? cloudHours : [],
    is('fog') && fogIndex ? fogHours(fogIndex, day) : [],
    is('wind') && wind.index ? windDay(wind.index, day)?.hours.map((h) => h.hour) ?? [] : [],
  ]
  // the shadows can be drawn at any hour: they don't change which
  const byHour = shadow || forecastHours.some((l) => l.length)
  const hours = byHour ? commonHours([...forecastHours, DAY_HOURS]) : []
  const hour = nearestHour(hours, minutes)
  const sky = useCloudsSky({ on: is('weather'), day: day || null, lightTime: hour === null ? null : hour * 60 })

  // The days each has; undefined: still loading, null: none
  const cloudDays = clouds.index && clouds.index.days.filter((d) => d.hours.length).map((d) => d.day)
  const days: Record<Condition, string[] | null | undefined> = {
    weather: points && points.dates,
    sunlight: cloudDays,
    clouds: cloudDays,
    fog: fogIndex && fogDays(fogIndex),
    snow: snowIndex && snowIndex.days.map((d) => d.day),
    freshsnow: day ? [day] : [], // measured: the same whatever the day
    avalanches: bulletin,
    wind: wind.index && wind.index.days.filter((d) => d.hours.length).map((d) => d.day),
  }
  const on = conditionsOf(activity).filter((id) => conditions.includes(id))
  const missing = on.filter((id) => days[id] !== undefined && !days[id]?.includes(day))

  const fogShown = fogIndex && !missing.includes('fog') && hour !== null ? fogHour(fogIndex, day, hour) : null
  const at = clouds.hour?.time
  const fogUnder = fogIndex?.hours.find((h) => h.time === at) ?? null // at the clouds' hour
  const sun = useMemo(() => (hour === null ? null : sunPosition(day, hour * 60, SWISS_MIDDLE.lat, SWISS_MIDDLE.lon)), [day, hour])
  const altitude = sun?.altitude ?? 0
  const sunSpots = useMemo<SunSpots | null>(
    () => (cloudy && clouds.index && clouds.hour ? { clouds: clouds.index, cloudsHour: clouds.hour, fog: fogUnder ? fogIndex! : null, fogHour: fogUnder, altitude } : null),
    [cloudy, clouds.index, clouds.hour, fogUnder, fogIndex, altitude],
  )
  return {
    /** Those it can show, the one it shows (null: nothing goes by the hour), and whether that's still on its way */
    hours, hour, fetching: clouds.loading || wind.loading, loading: on.some((id) => days[id] === undefined),
    /** Those without a forecast for the day, and the last day one of them has */
    missing, until: missing.filter((id) => id !== 'avalanches').map((id) => days[id]?.at(-1) ?? '').sort().at(-1) || null,
    fogIndex: fogIndex ?? null, fogHour: fogShown, cloudsHour: clouds.hour,
    /** The layers it draws */
    overlays: on.filter((id) => days[id]?.includes(day)),
    /** What the map needs for it */
    onMap: {
      weather: points ?? null,
      weatherDate: day || null,
      weatherModel: sky,
      fog: { index: fogIndex ?? null, hour: fogShown },
      snowModel: { index: snowIndex ?? null, day: snowIndex ? snowDay(snowIndex, day) : null },
      wind: wind.grid,
      clouds: clouds.grid,
      sunSpots,
      sun: shadow ? sun : null,
    },
  }
}
export type MapWeather = ReturnType<typeof useMapWeather>
