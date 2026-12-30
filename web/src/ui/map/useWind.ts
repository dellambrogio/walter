// The wind forecast for the hiking day: its index, the hour shown on the map (the fog's: the dock's light's hour, else
// FOG_HOUR; the nearest the forecast has) and its grid while the Wind layer is on, and the day's grids (every hour)
// while the activity has the wind (the trail panel's row and the Wind filter).

import { useEffect, useState } from 'react'
import { FOG_HOUR, fetchWindDay, fetchWindGrid, fetchWindIndex, windDay, windHour, type WindGrid, type WindHour, type WindIndex } from '../../data_providers/meteoswiss/api'

export type Wind = {
  index: WindIndex | null | undefined // undefined: not loaded (yet); null: none in the bundle
  day: string
  hour: WindHour | null // shown on the map; null: none for the day
  grid: WindGrid | null // the hour's, while the layer is on
  dayGrids: Map<number, WindGrid> | null // the day's, by hour; null: none (yet)
  loading: boolean // the hour's grid is wanted and not here yet
}

export function useWind({ layer, activity, day, lightTime }: { layer: boolean; activity: boolean; day: string; lightTime: number | null }): Wind {
  const [index, setIndex] = useState<WindIndex | null | undefined>(undefined)
  useEffect(() => {
    if ((layer || activity) && index === undefined) fetchWindIndex().then(setIndex)
  }, [layer, activity, index])
  const hour = index ? windHour(index, day, lightTime === null ? FOG_HOUR : Math.floor(lightTime / 60)) : null

  const [grid, setGrid] = useState<{ file: string; grid: WindGrid } | null>(null)
  const wanted = layer && index && hour ? hour : null
  useEffect(() => {
    if (!wanted || !index) return
    let live = true
    fetchWindGrid(index, wanted)
      .then((g) => live && setGrid({ file: wanted.file, grid: g }))
      .catch(() => {}) // no grid: no wind on the map
    return () => {
      live = false
    }
  }, [index, wanted])

  const [dayGrids, setDayGrids] = useState<{ day: string; grids: Map<number, WindGrid> } | null>(null)
  const forecastDay = activity && index ? windDay(index, day) : null
  useEffect(() => {
    if (!forecastDay || !index) return
    let live = true
    fetchWindDay(index, forecastDay).then((grids) => live && grids.size && setDayGrids({ day: forecastDay.day, grids }))
    return () => {
      live = false
    }
  }, [index, forecastDay])

  return {
    index,
    day,
    hour,
    grid: wanted && grid?.file === wanted.file ? grid.grid : null,
    loading: !!wanted && grid?.file !== wanted.file,
    dayGrids: forecastDay && dayGrids?.day === forecastDay.day ? dayGrids.grids : null,
  }
}
