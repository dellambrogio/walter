// The rain, snow, clouds and storms for the hiking day: the index (while the activity has the Clouds or Sunlight layer,
// on or not: its days grey the layers out), and while one is on the hour shown on
// the map (the fog's and the wind's: the dock's light's hour, else FOG_HOUR; the nearest the forecast has) and its grid.

import { useEffect, useState } from 'react'
import { FOG_HOUR, fetchCloudsGrid, fetchCloudsIndex, cloudsHour, type CloudsGrid, type CloudsHour, type CloudsIndex } from '../../data_providers/meteoswiss/api'

export type Clouds = {
  index: CloudsIndex | null | undefined // undefined: not loaded (yet); null: none in the bundle
  day: string
  hour: CloudsHour | null // shown on the map; null: none for the day
  grid: CloudsGrid | null // the hour's
  loading: boolean // the hour's grid is wanted and not here yet
}

export function useClouds({ layer, activity, day, lightTime }: { layer: boolean; activity: boolean; day: string; lightTime: number | null }): Clouds {
  const [index, setIndex] = useState<CloudsIndex | null | undefined>(undefined)
  useEffect(() => {
    if ((layer || activity) && index === undefined) fetchCloudsIndex().then(setIndex)
  }, [layer, activity, index])
  const hour = index ? cloudsHour(index, day, lightTime === null ? FOG_HOUR : Math.floor(lightTime / 60)) : null

  const [grid, setGrid] = useState<{ file: string; grid: CloudsGrid } | null>(null)
  const wanted = layer && index && hour ? hour : null
  useEffect(() => {
    if (!wanted || !index) return
    let live = true
    fetchCloudsGrid(index, wanted)
      .then((g) => live && setGrid({ file: wanted.file, grid: g }))
      .catch(() => {}) // no grid: nothing on the map
    return () => {
      live = false
    }
  }, [index, wanted])

  return {
    index,
    day,
    hour,
    grid: wanted && grid?.file === wanted.file ? grid.grid : null,
    loading: !!wanted && grid?.file !== wanted.file,
  }
}
