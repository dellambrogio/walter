// How well each hike suits the hiking day (bestForDay.ts), for the list's sort Best for this day and the panel Good hikes (ui/suggest)

import { useMemo } from 'react'
import type { StageSummary } from '../../data_providers/swissmobility/api'
import type { Weather } from '../../data_providers/meteoswiss/api'
import type { WaysFile } from '../../data_providers/ways'
import { loadLunch, loadOrigin } from '../../storage/store'
import { useNoTransit } from '../trip/useNoTransit'
import { minutesOfClock } from '../shared/dates'
import { dayFit, type DayFit, type DayTests } from './bestForDay'
import { useDayTests } from './useDayTests'

type Options = { weather: Weather | null; day: string; awayKm?: (s: StageSummary) => number | null; ways?: WaysFile } // awayKm: from the start station unless given; kept between renders; ways: useDayTests' own

/** By the hikes' ids; null while off, or without hikes. tests: what was found out of the day, its `missing` undefined while it loads */
export function useDayFits(on: boolean, hikes: StageSummary[] | null, { weather, day, awayKm, ways }: Options): { fits: Map<string, DayFit> | null; tests: DayTests } {
  const tests = useDayTests(on, day, ways)
  const noTransit = useNoTransit()
  const fits = useMemo(() => {
    if (!on || !hikes) return null
    const outing = { leave: minutesOfClock(loadOrigin()?.departure ?? '08:00'), lunch: loadLunch(), noTransit }
    return new Map(hikes.map((s): [string, DayFit] => [s.id, dayFit(s, { weather, day, tests, awayKm: awayKm ? awayKm(s) : s.station_km, outing })]))
  }, [on, hikes, weather, day, tests, awayKm, noTransit])
  return { fits, tests }
}
