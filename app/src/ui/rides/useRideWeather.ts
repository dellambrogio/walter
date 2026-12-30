import { useCallback, useEffect, useState } from 'react'
import { dayHours, fetchLineWeather, type HourWeather, type LineWeather } from '../../data_providers/meteoswiss/api'
import type { RideAlong } from '../../data_providers/openstreetmap/api'
import { useHours } from '../sections/useHours'

/** A ride's line for its forecast, which goes by its place and its highest and lowest point only: the first has the one, the rest the other */
export function weatherLine({ line, profile }: Pick<RideAlong, 'line' | 'profile'>): [number, number, number][] {
  const low = profile.elevations.reduce((a, b) => Math.min(a, b), Infinity)
  const top = profile.elevations.reduce((a, b) => Math.max(a, b), -Infinity)
  return Number.isFinite(low) ? line.map(([lon, lat], i) => [lon, lat, i === 0 ? top : low]) : []
}

/** The forecast of a day's ride, for its shared picture: its days, and its hours; `ride` null (loading, or a route of several days): none */
export function useRideWeather(ride: RideAlong | null): { weather: LineWeather | null; hoursOn: (day: string) => HourWeather[] } {
  const [got, setGot] = useState<{ ride: RideAlong; weather: LineWeather } | null>(null)
  useEffect(() => {
    const line = ride ? weatherLine(ride) : []
    if (!ride || !line.length) return
    const controller = new AbortController()
    fetchLineWeather(line, controller.signal)
      .then((weather) => setGot({ ride, weather }))
      .catch(() => {}) // optional, like the hikes' forecast
    return () => controller.abort()
  }, [ride])
  const weather = got && got.ride === ride ? got.weather : null
  const file = useHours(weather?.weather.point_key ?? null)
  const hoursOn = useCallback((day: string) => (file && weather ? dayHours(file, weather.weather, day, { date: '', hour: 0 }) : []), [file, weather])
  return { weather, hoursOn }
}
