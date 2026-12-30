import { useEffect, useState } from 'react'
import { fetchHours, type HoursFile } from '../../data_providers/meteoswiss/api'

/** The hourly forecast of a point (StageWeather's point_key); null until it's there, or when the bundle has none */
export function useHours(point: string | null): HoursFile | null {
  const [got, setGot] = useState<{ point: string; hours: HoursFile | null } | null>(null)
  useEffect(() => {
    if (!point) return
    let live = true
    fetchHours(point).then((hours) => live && setGot({ point, hours }))
    return () => {
      live = false
    }
  }, [point])
  return got?.point === point ? got.hours : null
}
