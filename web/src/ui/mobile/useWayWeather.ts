import { useEffect, useState } from 'react'
import { fetchLineWeather, type Weather } from '../../data_providers/meteoswiss/api'
import { weatherLine, type PlannedWay } from '../../selection/plannedWay'

/** The forecast with the planned way's own in it: a hike's is there already, another's is worked out along its line */
export function useWayWeather(way: PlannedWay, hikes: Weather | null): Weather | null {
  const [got, setGot] = useState<{ way: PlannedWay; weather: Weather } | null>(null)
  useEffect(() => {
    const line = way.kind === 'hike' && !way.mine ? [] : weatherLine(way)
    if (!line.length) return
    const controller = new AbortController()
    fetchLineWeather(line, controller.signal)
      .then(({ run, dates, weather }) => !controller.signal.aborted && setGot({ way, weather: { run, dates, stages: { [way.id]: weather } } }))
      .catch(() => {}) // optional, like the hikes'
    return () => controller.abort()
  }, [way])
  return got?.way === way ? got.weather : hikes // until then its days, without weather
}
