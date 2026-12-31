// The stages the results list and the map show: by the filters and the layers' forecasts
import { useEffect, useMemo, useState } from 'react'
import { fetchStages, type StageSummary } from '../../data_providers/swissmobility/api'
import type { Origin } from '../../storage/store'
import { isOn, type Activity } from '../activities/activities'
import { matches, toExpression, usableFilters, type Filters } from '../search/filters'
import type { Forecast } from './useForecast'

interface Options {
  activity: Activity
  filters: Filters
  origin: Origin | null
  forecast: Forecast
  favourites: ReadonlySet<string>
  done: ReadonlySet<string>
}

export function useStageList({ activity, filters, origin, forecast, favourites, done }: Options) {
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
  const mapFilter = useMemo(() => toExpression(query, stages, weather, favourites, layerTests, done), [query, stages, weather, favourites, layerTests, done])

  return { stages, stagesError, everywhere, results, activityTotal, mapFilter }
}
