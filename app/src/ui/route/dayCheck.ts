// Is the hike a good idea on the day picked? What speaks against it, from the closures, the avalanche danger and the snow on its way and the
// hour it ends: the warning at the top of a hike's panel (DayWarning.tsx). Whichever layers are on. Nothing found
// is no "all clear" (the avalanche bulletin is for a day at most, and starts at level 3 here): then there is no warning, and nothing says the hike is fine.

import { useMemo } from 'react'
import { lineSnow, type SnowGrid } from '../../data_providers/meteoswiss/api'
import { formatHours } from '../shared/format'
import { sunPlace, sunTimes } from '../shared/sun'
import { useOpenPlan } from '../trip/openPlan'
import { minutesOf } from '../../data_providers/sbb/clock'
import type { Closure } from '../../data_providers/geoadmin/api'
import { avalancheReason, useDangerOnWay, type Danger } from './avalancheOnWay'
import { lasting, useClosuresOnWay, type OnWay } from './closedWay'
import { hikeThatFits, useEarlierTrain } from './earlierTrain'

/** Snow on a summer trail, cm: from here on it slows and hides the way… */
export const SNOW_CAUTION = 10
/** …and from here on it's no hike any more */
export const SNOW_BAD = 30
/** Minutes of daylight left at the end, under which there's little to spare */
export const DAYLIGHT_CAUTION = 60

export type DayReason = { bad: boolean; text: string; short: string; closure?: Closure; avalanche?: Danger } // closure, avalanche: the details, to unfold
/** What to do about an end too late: an earlier connection, with the daylight it leaves, or none, with the hike that
 *  would fit (minutes; null: none worth it) */
export type DayFix = { depart: string; left: number; take: () => void } | { depart: null; fits: number | null }
export type Unchecked = 'closures' | 'avalanches'
export type DayCheck = { day: string; bad: boolean; reasons: DayReason[]; fix: DayFix | null; unchecked: Unchecked[] } // unchecked: what couldn't be asked; with no reasons, that's all there is to say
/** A day's snow grid, as the forecast has it */
export type DaySnow = { day: string; grid: SnowGrid }

/** As exact as a ~1 km model is: deep snow to the nearest 10 cm */
const about = (cm: number) => (cm >= 50 ? Math.round(cm / 10) * 10 : Math.round(cm))

export const span = (minutes: number) => (minutes < 60 ? `${minutes} min` : formatHours(minutes / 60))

/** What speaks against a hike; null for what isn't known. Times in minutes since midnight */
export function dayReasons({ snowCm, end, sunset }: { snowCm: number | null; end: number | null; sunset: number | null }): DayReason[] {
  const reasons: DayReason[] = []
  if (snowCm !== null && snowCm >= SNOW_CAUTION) {
    reasons.push({ bad: snowCm >= SNOW_BAD, text: `Up to about ${about(snowCm)} cm of snow on the way`, short: `${about(snowCm)} cm snow` })
  }
  if (end !== null && sunset !== null) {
    const left = Math.round(sunset) - Math.round(end)
    if (left < 0) reasons.push({ bad: true, text: `You finish ${span(-left)} after sunset`, short: `${span(-left)} past sunset` })
    else if (left === 0) reasons.push({ bad: false, text: 'You finish at sunset', short: 'ends at sunset' })
    else if (left < DAYLIGHT_CAUTION) reasons.push({ bad: false, text: `You finish only ${span(left)} before sunset`, short: 'ends near sunset' })
  }
  return reasons
}

/** What's closed on the way. With an official detour the hike can still be done. A winter trail often runs on a hiking trail
 *  closed for the winter: said, but no more than a caution */
export function closureReasons(found: OnWay[], onSnow: boolean): DayReason[] {
  return found.map(({ closure: c, detour }) => {
    const why = [c.reason === 'Other' ? null : c.reason?.toLowerCase(), lasting(c)].filter(Boolean).join(', ')
    const what = c.kind === 'detour' ? 'Detour on the way' : onSnow ? 'The hiking trail here is closed' : detour ? 'Trail closed, with a detour' : 'Trail closed'
    return { bad: c.kind === 'closure' && !detour && !onSnow, text: `${what}: ${c.title}${why ? ` (${why})` : ''}`, short: c.kind === 'detour' || detour ? 'detour' : 'trail closed', closure: c }
  })
}

const swissDay = (ahead: number) => new Date(Date.now() + ahead * 86_400_000).toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' }) // YYYY-MM-DD

type Options = {
  planKey: string // the panel's planner's: its hike's end
  wxDay: string // the hiking day; '': the plan's
  line: [number, number][] | null // lon, lat
  elevations: number[] | null // its profile, at even steps along the line
  snow: DaySnow | null
  onSnow?: boolean // a snowshoe or winter hiking trail: snow is what it's for
}

/** The open hike's check, with the most snow on its way that day (null: not known) */
export function useDayCheck({ planKey, wxDay, line, elevations, snow, onSnow = false }: Options): { check: DayCheck | null; snowCm: number | null } {
  const open = useOpenPlan()
  const plan = open?.key === planKey && (!wxDay || open.plan?.day === wxDay) ? open.plan : null
  const day = plan?.day ?? (wxDay || swissDay(0))
  const closures = useClosuresOnWay(line, day)
  const closed = useMemo(() => (Array.isArray(closures) ? closureReasons(closures, onSnow) : []), [closures, onSnow])
  const danger = useDangerOnWay(line, elevations, day, day === swissDay(0) || day === swissDay(1))
  const hazards = useMemo(() => (danger && danger !== 'failed' ? [...closed, avalancheReason(danger)] : closed), [closed, danger])
  const unchecked = useMemo(() => [...(closures === 'failed' ? ['closures' as const] : []), ...(danger === 'failed' ? ['avalanches' as const] : [])], [closures, danger])
  const snowCm = useMemo(() => (snow && line && snow.day === day ? lineSnow(snow.grid, line) : null), [snow, line, day])
  const sunset = useMemo(() => {
    const place = plan && sunPlace(plan.stops?.start ?? null, plan.stops?.end ?? null)
    return place ? (sunTimes(day, place.lat, place.lon)?.set ?? null) : null
  }, [plan, day])
  const snowOnWay = onSnow ? null : snowCm
  const left = plan && sunset !== null ? Math.round(sunset) - Math.round(plan.hike.end) : null
  // Not where the snow, a closure or the avalanche danger already advises against it: an earlier train wouldn't make it a good day
  const late = left !== null && left < DAYLIGHT_CAUTION && !(snowOnWay !== null && snowOnWay >= SNOW_BAD) && !hazards.some((r) => r.bad)
  const stopId = plan?.stops?.start?.id
  const earlier = useEarlierTrain(
    late && plan && sunset !== null && stopId
      ? {
          day, origin: plan.origin, stopId, left, wanted: DAYLIGHT_CAUTION, sunset: Math.round(sunset),
          walk: plan.hike.start - minutesOf(plan.out.arrive, day), hike: plan.hike.end - plan.hike.start,
        }
      : null,
  )
  const pickOut = open?.pickOut
  const check = useMemo((): DayCheck | null => {
    const reasons = [...hazards, ...dayReasons({ snowCm: snowOnWay, end: plan?.hike.end ?? null, sunset })]
    if (!reasons.length && !unchecked.length) return null
    const { trip } = earlier ?? {}
    const fix: DayFix | null = !earlier || !plan || !pickOut || left === null ? null
      : trip ? { depart: trip.depart.slice(11, 16), left: earlier.left, take: () => pickOut(trip) }
      : { depart: null, fits: hikeThatFits(Math.floor(plan.hike.time_h * 60), left, DAYLIGHT_CAUTION) }
    return { day, bad: reasons.some((r) => r.bad), reasons, fix, unchecked }
  }, [plan, day, hazards, unchecked, snowOnWay, sunset, left, earlier, pickOut])
  return { check, snowCm }
}
