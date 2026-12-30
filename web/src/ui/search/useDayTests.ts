// The fog and the snow models, the closures, the avalanche danger and the views on the hiking day, for the sort Best for this day: whichever
// layers are on, and at the fog's usual hour, so the list doesn't move with the dock's light. Loaded only while that sort is on.

import { useEffect, useState } from 'react'
import { aboveFog, fetchDeckGrid, fetchFogGrid, fetchFogIndex, fetchSnowGrid, fetchSnowIndex, fogHour, hikeSnow, lineSnow, snowDay, type SnowGrid } from '../../data_providers/meteoswiss/api'
import type { StageSummary } from '../../data_providers/swissmobility/api'
import { toWgs84 } from '../../data_providers/swisstopo/geo'
import { closuresHold, fetchWays, wayPoints, type WayClosure, type WaysFile } from '../../data_providers/ways'
import type { BulletinFeature } from '../../data_providers/slf/api'
import { avalancheReason, bulletin, covers, dangerAt } from '../route/avalancheOnWay'
import { inForce, type OnWay } from '../route/closedWay'
import { closureReasons, type Checked, type DayReason } from '../route/dayCheck'
import { WINTER } from '../shared/levels'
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
    const points = way ? wayPoints(way) : []
    const cm = points.length ? lineSnow(grid, points.map((p) => toWgs84(p.at)), points.map((p) => (p.low + p.top) / 2)) : hikeSnow(grid, s.ends, s.bbox)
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

/** What of the closures and the avalanche danger isn't known of any hike, and what of one alone, as it has no line;
 *  regions null: the bulletin can't be reached; none: there is no bulletin, as in summer */
export function hazardGaps(file: WaysFile | null, regions: BulletinFeature[] | null, day: string, now: number): { missing: Checked[]; unknown: (s: StageSummary) => Checked[] } {
  const closures = !!file && closuresHold(file, now)
  const rated = !!file && !!regions?.some((f) => covers(f, day))
  const missing: Checked[] = [...(closures ? [] : ['closures' as const]), ...(rated || regions?.length === 0 ? [] : ['avalanches' as const])]
  const alone: Checked[] = [...(closures ? ['closures' as const] : []), ...(rated ? ['avalanches' as const] : [])]
  return { missing, unknown: (s) => (file?.stages[s.id] ? [] : alone) }
}

async function hazardTest(day: string, ways: Promise<WaysFile | null>): Promise<Pick<DayTests, 'hazards' | 'missing' | 'unknown'>> {
  const [file, regions] = await Promise.all([ways.catch(() => null), bulletin().catch(() => null)])
  const now = Date.now()
  return { hazards: file ? hazardsOf(file, regions ?? [], day, now) : undefined, ...hazardGaps(file, regions, day, now) }
}

async function viewsTest(): Promise<DayTests['views']> {
  const scores = await fetchPanoramas()
  return scores ? (s) => scores[s.id] ?? null : undefined
}

/** Each test only when its model has the day; none until loaded. own: the ways of what isn't a hike (rides, ski trails), kept between renders */
export function useDayTests(on: boolean, day: string, own?: WaysFile): DayTests {
  const [loaded, setLoaded] = useState<{ day: string; own?: WaysFile; tests: DayTests } | null>(null)
  useEffect(() => {
    if (!on) return
    let live = true
    const ways = own ? Promise.resolve(own) : fetchWays()
    // one that fails leaves the others
    Promise.all([fogTest(day).catch(() => undefined), snowTest(day, ways).catch(() => undefined), hazardTest(day, ways), viewsTest()])
      .then(([fog, snow, hazards, views]) => live && setLoaded({ day, own, tests: { fog, snow, views, ...hazards, missing: [...(hazards.missing ?? []), ...(snow ? [] : ['snow' as const])] } }))
    return () => {
      live = false
    }
  }, [on, day, own])
  return on && loaded?.day === day && loaded.own === own ? loaded.tests : NONE
}
