// The model's weather behind the map's weather symbols when a time is picked in the dock, while the Weather layer is
// on: the grid of that hour (the nearest the Clouds forecast has, as the Clouds layer shows it). Null without a time,
// or when the forecast doesn't reach the day: the symbols then are MeteoSwiss's daily ones.

import { useEffect, useState } from 'react'
import { cloudsHour, fetchCloudsGrid, fetchCloudsIndex, type CloudsGrid, type CloudsIndex } from '../../data_providers/meteoswiss/api'

/** The hour's grid and the hour: "08:00" */
export type CloudsSky = { grid: CloudsGrid; hour: string }

export function useCloudsSky({ on, day, lightTime }: { on: boolean; day: string | null; lightTime: number | null }): CloudsSky | null {
  const [index, setIndex] = useState<CloudsIndex | null | undefined>(undefined)
  useEffect(() => {
    if (on && index === undefined) fetchCloudsIndex().then(setIndex)
  }, [on, index])
  const one = index && day && lightTime !== null ? cloudsHour(index, day, Math.floor(lightTime / 60)) : null
  const key = one?.file ?? ''

  const [got, setGot] = useState<{ key: string; sky: CloudsSky } | null>(null)
  useEffect(() => {
    if (!on || !index || !one) return
    let live = true
    fetchCloudsGrid(index, one)
      .then((grid) => live && setGot({ key: one.file, sky: { grid, hour: `${String(one.hour).padStart(2, '0')}:00` } }))
      .catch(() => {}) // no grid: the daily symbols
    return () => {
      live = false
    }
  }, [on, index, one])
  return on && key && got?.key === key ? got.sky : null
}
