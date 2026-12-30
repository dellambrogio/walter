// The stages and My Hikes the results list and the map show: by the filters, the layers' forecasts and the map area
import { useEffect, useMemo, useState } from 'react'
import { fetchStages, type StageSummary } from '../../data_providers/swissmobility/api'
import type { BBox, LonLat } from '../../data_providers/swisstopo/api'
import type { MyHikeCollection, MyHikeProperties } from '../../storage/myHikes'
import type { Origin } from '../../storage/store'
import { isOn, type Activity } from '../activities/activities'
import { matches, matchesMyHike, toExpression, usableFilters, type Filters } from '../search/filters'
import { overlaps, pointsBox } from './link'
import type { Forecast } from './useForecast'

/** One of My Hikes in the list, with its two ends: how far it is from a place */
export type ListedMyHike = MyHikeProperties & { ends: LonLat[] }

interface Options {
  activity: Activity
  filters: Filters
  origin: Origin | null
  forecast: Forecast
  favourites: ReadonlySet<string>
  done: ReadonlySet<string>
  myHikes: MyHikeCollection | null
  /** The map's area, and whether the list is only of what's in it */
  view: BBox | null
  inViewOnly: boolean
}

export function useStageList({ activity, filters, origin, forecast, favourites, done, myHikes, view, inViewOnly }: Options) {
  const { weather, showWeather, showFog, fogShown, showSnow, snowShown, layerTests } = forecast
  const [stages, setStages] = useState<StageSummary[] | null>(null)
  const [stagesError, setStagesError] = useState(false)
  // The stages again when the start station changes: their distance from it
  useEffect(() => {
    const controller = new AbortController()
    fetchStages(controller.signal)
      .then(setStages)
      .catch((e: Error) => e.name !== 'AbortError' && setStagesError(true))
    return () => controller.abort()
  }, [origin])
  // A layer's filter that's hidden or greyed out (its layer off, or no forecast for the day) is left out of the query;
  // the filters (HikeFilters) are hidden or greyed out on the same conditions
  const usable = {
    weather: showWeather && !!weather?.dates.includes(filters.wxDay),
    fog: showFog && !!fogShown,
    snow: showSnow && !!snowShown,
  }
  const query = useMemo(
    () => usableFilters(filters, { weather: usable.weather, fog: usable.fog, snow: usable.snow }),
    [filters, usable.weather, usable.fog, usable.snow],
  )
  // In every canton, for the phone's count of each, whichever is picked
  const everywhere = useMemo(
    () => stages && stages.filter((s) => matches({ ...query, canton: '' }, s, weather, favourites, layerTests, done)),
    [stages, query, weather, favourites, layerTests, done],
  )
  const results = useMemo(() => (everywhere && query.canton ? everywhere.filter((s) => s.canton === query.canton) : everywhere), [everywhere, query.canton])
  // Of how many: the stages this activity can list (Hiking's count leaves out the snowshoe and winter trails)
  const activityTotal = useMemo(() => stages?.filter((s) => isOn(activity, s.level)).length ?? 0, [stages, activity])
  // The list follows the map: only matching stages that overlap the visible area
  const listed = useMemo(
    () => (results && inViewOnly && view ? results.filter((s) => overlaps(s.bbox, view)) : results),
    [results, inViewOnly, view],
  )
  // My Hikes in the results: by the search, the distance, time and ascent filters, and the map area like the stages
  const listedMyHikes = useMemo(
    () =>
      (myHikes?.features ?? [])
        .filter((f) => matchesMyHike(filters, f.properties))
        .filter((f) => !inViewOnly || !view || overlaps(pointsBox(f.geometry.coordinates), view))
        .map((f): ListedMyHike => ({ ...f.properties, ends: [f.geometry.coordinates[0], f.geometry.coordinates[f.geometry.coordinates.length - 1]] })),
    [myHikes, filters, inViewOnly, view],
  )
  const mapFilter = useMemo(() => toExpression(query, stages, weather, favourites, layerTests, done), [query, stages, weather, favourites, layerTests, done])

  return { stages, stagesError, everywhere, results, activityTotal, listed, listedMyHikes, mapFilter }
}
