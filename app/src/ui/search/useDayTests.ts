// The fog and the snow models, the closures, the avalanche danger and the views on the hiking day, for the sort Best for this day: whichever
// layers are on, and at the fog's usual hour, so the list doesn't move with the dock's light. Loaded only while that sort is on.

import { useEffect, useState } from 'react'
import { aboveFog, fetchDeckGrid, fetchFogGrid, fetchFogIndex, fetchSnowGrid, fetchSnowIndex, fogHour, hikeSnow, lineSnow, snowDay, type SnowGrid } from '../../data_providers/meteoswiss/api'
import type { StageSummary } from '../../data_providers/swissmobility/api'
import { toWgs84 } from '../../data_providers/swisstopo/geo'
import { closuresHold, fetchWays, wayPoints, type WayClosure, type WaysFile } from '../../data_providers/ways'
import type { BulletinFeature } from '../../data_providers/slf/api'
import { avalancheReason, bulletin, dangerAt } from '../route/avalancheOnWay'
import { inForce, type OnWay } from '../route/closedWay'
import { closureReasons, type DayReason } from '../route/dayCheck'
import { WINTER } from '../shared/levels'
import { todayIso, tomorrowIso } from '../shared/dates'
import type { DayTests } from './bestForDay'
import { fetchPanoramas } from './usePanoramas'

const NONE: DayTests = {}

async function fogTest(day: string): Promise<DayTests['fog']> {
  const index = await fetchFogIndex()
  const hour = index && fogHour(index, day)
  if (!index || !hour) return undefined
  const [grid, deck] = await Promise.all([fetchFogGrid(index, hour), fetchDeckGrid(index, hour)?.catch(() => null) ?? null])
  return (s) => aboveFog(grid, s.bbox, s.top_m, deck)
}

/** The most snow on a stage's way, as the panel's (lineSnow) but by its rough line; without one, at its ends and middle */
export function snowOf(grid: SnowGrid, file: WaysFile | null): (s: StageSummary) => number | null {
  const found = new Map<string, number | null>() // once for each: the list is sorted again as the filters change
  return (s) => {
    const before = found.get(s.id)
    if (before !== undefined) return before
    const way = file?.stages[s.id]
    const cm = way?.way.length ? lineSnow(grid, wayPoints(way).map((p) => toWgs84(p.at))) : hikeSnow(grid, s.ends, s.bbox)
    found.set(s.id, cm)
    return cm
  }
}

async function snowTest(day: string, ways: Promise<WaysFile | null>): Promise<DayTests['snow']> {
  const index = await fetchSnowIndex()
  const shown = index && snowDay(index, day)
  if (!index || !shown) return undefined
  const [grid, file] = await Promise.all([fetchSnowGrid(index, shown), ways.catch(() => null)])
  return snowOf(grid, file)
}

/** Those in force on the day, a detour only where nothing is closed there: as the panel's (closuresOnWay) */
export function closedThatDay(closed: WayClosure[], day: string): OnWay[] {
  const now = closed.filter((c) => inForce(c, day))
  const shut = now.filter((c) => c.kind === 'closure')
  const places = new Set(shut.map((c) => c.title))
  return [...shut, ...now.filter((c) => c.kind === 'detour' && !places.has(c.title))].map(({ detours, ...c }) => ({
    closure: { ...c, reason: null, description: null, provider: null, url: null, file: null },
    detour: c.kind === 'closure' && !!detours?.some((duration) => inForce({ duration }, day)),
  }))
}

/** The closures and the avalanche danger on a stage's way; each only when known */
export function hazardsOf(file: WaysFile, regions: BulletinFeature[], day: string, now: number): (s: StageSummary) => DayReason[] {
  const closuresKnown = closuresHold(file, now)
  const found = new Map<string, DayReason[]>() // once for each: the list is sorted again as the filters change
  return (s) => {
    const before = found.get(s.id)
    if (before) return before
    const way = file.stages[s.id]
    const danger = way && regions.length ? dangerAt(regions, wayPoints(way).map((p) => ({ ...p, at: toWgs84(p.at) })), day) : null
    const reasons = [
      ...(closuresKnown && way?.closed ? closureReasons(closedThatDay(way.closed, day), WINTER.includes(s.level)) : []),
      ...(danger ? [avalancheReason(danger)] : []),
    ]
    found.set(s.id, reasons)
    return reasons
  }
}

async function hazardTest(day: string, ways: Promise<WaysFile | null>): Promise<DayTests['hazards']> {
  const soon = day === todayIso() || day === tomorrowIso() // the bulletin is never about a later day
  const [file, regions] = await Promise.all([ways, soon ? bulletin().catch(() => []) : []])
  return file ? hazardsOf(file, regions, day, Date.now()) : undefined
}

async function viewsTest(): Promise<DayTests['views']> {
  const scores = await fetchPanoramas()
  return scores ? (s) => scores[s.id] ?? null : undefined
}

/** Each test only when its model has the day; none until loaded */
export function useDayTests(on: boolean, day: string): DayTests {
  const [loaded, setLoaded] = useState<{ day: string; tests: DayTests } | null>(null)
  useEffect(() => {
    if (!on) return
    let live = true
    const ways = fetchWays()
    // one that fails leaves the others
    Promise.all([fogTest(day).catch(() => undefined), snowTest(day, ways).catch(() => undefined), hazardTest(day, ways).catch(() => undefined), viewsTest()])
      .then(([fog, snow, hazards, views]) => live && setLoaded({ day, tests: { fog, snow, hazards, views } }))
    return () => {
      live = false
    }
  }, [on, day])
  return on && loaded?.day === day ? loaded.tests : NONE
}
