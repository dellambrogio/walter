// Is the hike a good idea on the day picked? What speaks against it, from the closures, the avalanche danger, the snow and the wind on its way
// and the hour it ends: the warning at the top of a hike's panel (DayWarning.tsx). Whichever layers are on. Nothing found
// is no "all clear": then a line says what was looked at and what wasn't, never that the hike is fine.

import { useMemo } from 'react'
import { dayHours, HIKING, snowOnWay, type SnowGrid, type StageWeather } from '../../data_providers/meteoswiss/api'
import { useHours } from '../sections/useHours'
import { formatHours } from '../shared/format'
import { sunPlace, sunTimes } from '../shared/sun'
import { useOpenPlan } from '../trip/openPlan'
import { minutesOf } from '../../data_providers/sbb/clock'
import type { Closure } from '../../data_providers/geoadmin/api'
import { avalancheReason, heights, useDangerOnWay, type Danger, type DangerAnswer } from './avalancheOnWay'
import { lasting, useClosuresOnWay, type OnWay } from './closedWay'
import { LEAST_SNOW } from '../suggest/outing'
import { dayWord, type DayKind } from '../trip/calendar'
import { hikeThatFits, useEarlierTrain } from './earlierTrain'

/** Snow on a summer trail, cm: from here on it slows and hides the way… */
export const SNOW_CAUTION = 10
/** …and from here on it's no hike any more */
export const SNOW_BAD = 30
/** Gusts on the way, km/h: from here on they push one about… */
export const GUST_CAUTION = 60
/** …and from here on it's a storm: branches fall, and one can be blown over */
export const GUST_BAD = 90
/** Minutes of daylight left at the end, under which there's little to spare */
export const DAYLIGHT_CAUTION = 60

export type DayReason = { bad: boolean; text: string; short: string; closure?: Closure; avalanche?: Danger } // closure, avalanche: the details, to unfold
/** What to do about an end too late: an earlier connection, with the daylight it leaves, or none, with the hike that
 *  would fit (minutes; null: none worth it) */
export type DayFix = { depart: string; left: number; take: () => void } | { depart: null; fits: number | null; word?: string }
export type Checked = 'closures' | 'avalanches' | 'snow' | 'wind'
/** In words, in the list too */
export const CHECKED: Record<Checked, string> = { closures: 'closures', avalanches: 'avalanche danger', snow: 'snow', wind: 'wind' }
/** What was looked at and is no reason against the hike, what's still asked, and what isn't known, with why */
export type DayStatus = { found: string[]; asking: Checked[]; unchecked: { what: Checked; why: string }[] }
export type DayCheck = { day: string; bad: boolean; reasons: DayReason[]; fix: DayFix | null; status: DayStatus }
/** A day's snow grid, as the forecast has it */
export type DaySnow = { day: string; grid: SnowGrid }

/** As exact as a ~1 km model is: deep snow to the nearest 10 cm */
const about = (cm: number) => (cm >= 50 ? Math.round(cm / 10) * 10 : Math.round(cm))

export const span = (minutes: number) => (minutes < 60 ? `${minutes} min` : formatHours(minutes / 60))

/** How much of the way has too much snow: a pass, or all of it */
function deepPart({ deepKm, km }: { deepKm: number; km: number }): string {
  if (deepKm >= km * 0.9) return `, ${SNOW_BAD} cm or more nearly all the way`
  const tenths = Math.round((deepKm / km) * 10) // no km: the line's length isn't quite the hike's own
  return `, ${SNOW_BAD} cm or more on ${tenths < 1 ? 'a short part' : `about ${tenths * 10}%`} of it`
}

/** What speaks against a hike; null for what isn't known. Times in minutes since midnight */
export function dayReasons({ snowCm, gust = null, deep, end, sunset, bare = null }: { bare?: number | null; snowCm: number | null; gust?: number | null; deep?: { deepKm: number; km: number } | null; end: number | null; sunset: number | null }): DayReason[] {
  const reasons: DayReason[] = []
  if (bare !== null) reasons.push({ bad: false, text: bare < 1 ? 'No snow on the trail' : `Hardly any snow on the trail: up to about ${about(bare)} cm`, short: bare < 1 ? 'no snow' : 'hardly any snow' })
  if (snowCm !== null && snowCm >= SNOW_CAUTION) {
    reasons.push({ bad: snowCm >= SNOW_BAD, text: `Up to about ${about(snowCm)} cm of snow on the way${snowCm >= SNOW_BAD && deep ? deepPart(deep) : ''}`, short: `${about(snowCm)} cm snow` })
  }
  if (gust !== null && gust >= GUST_CAUTION) reasons.push({ bad: gust >= GUST_BAD, text: `Gusts of up to ${Math.round(gust)} km/h on the way`, short: `gusts ${Math.round(gust)} km/h` })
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
export function closureReasons(found: OnWay[], onSnow: boolean, way: 'Trail' | 'Route' = 'Trail'): DayReason[] {
  return found.map(({ closure: c, detour }) => {
    const why = [c.reason === 'Other' ? null : c.reason?.toLowerCase(), lasting(c)].filter(Boolean).join(', ')
    const what = c.kind === 'detour' ? 'Detour on the way' : onSnow ? 'The hiking trail here is closed' : detour ? `${way} closed, with a detour` : `${way} closed`
    return { bad: c.kind === 'closure' && !detour && !onSnow, text: `${what}: ${c.title}${why ? ` (${why})` : ''}`, short: c.kind === 'detour' || detour ? 'detour' : `${way.toLowerCase()} closed`, closure: c }
  })
}

type Answers = {
  closures: OnWay[] | null | 'failed' | 'unknown' // null, here and below: still asked; unknown: a ski trail's, nobody reports them
  danger: DangerAnswer | null
  snowCm: number | null | 'none' // 'none': not known for the day or the place
  gust?: number | null // here null: no forecast by the hour for the day; undefined: not looked at
  onSnow: boolean
  bare?: boolean // too little snow for a ski trail: in the warning
}

/** What the warning doesn't say: each of the four is in it, or here */
export function dayStatus({ closures, danger, snowCm, gust, onSnow, bare = false }: Answers): DayStatus {
  const status: DayStatus = { found: [], asking: [], unchecked: [] }
  if (closures === null) status.asking.push('closures')
  else if (closures === 'unknown') status.unchecked.push({ what: 'closures', why: 'ask the resort whether it’s open and groomed' })
  else if (closures === 'failed') status.unchecked.push({ what: 'closures', why: 'the federal map service can’t be reached' })
  else if (!closures.length) status.found.push('no closures found')

  if (danger === null) status.asking.push('avalanches')
  else if (danger === 'failed') status.unchecked.push({ what: 'avalanches', why: 'the SLF’s bulletin can’t be reached' })
  else if (danger === 'unrated') status.unchecked.push({ what: 'avalanches', why: 'no bulletin for this day here' })
  else if (danger === 'low') status.found.push('avalanche danger below level 3')

  if (snowCm === null) status.asking.push('snow')
  else if (snowCm === 'none') status.unchecked.push({ what: 'snow', why: 'no forecast for this day here' })
  else if (!bare && (onSnow || snowCm < SNOW_CAUTION)) status.found.push(snowCm < 1 ? 'no snow' : `up to about ${about(snowCm)} cm of snow`)
  if (gust === null) status.unchecked.push({ what: 'wind', why: 'no forecast by the hour for this day' })
  else if (gust !== undefined && gust < GUST_CAUTION) status.found.push(`gusts below ${GUST_CAUTION} km/h`)
  return status
}

const swissToday = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Europe/Zurich' }) // YYYY-MM-DD

type Options = {
  planKey: string // the panel's planner's: its hike's end
  wxDay: string // the hiking day; '': the plan's
  line: [number, number][] | null // lon, lat
  elevations: number[] | null // its profile, at even steps along the line
  snow: DaySnow | 'none' | null // 'none': no forecast for the day; null: still loading
  weather: StageWeather | null // its forecast point, for the wind
  onSnow?: boolean // a snowshoe or winter hiking trail: snow is what it's for
  kind?: DayKind // a hike unless said
  closuresLayer?: string // the map layer with a ride's closures; the hiking trails' without it
  range?: [low: number, top: number] // without a profile, for the avalanches
}

/** The open hike's check, with the most snow on its way that day (null: not known) */
export function useDayCheck({ planKey, wxDay, line, elevations, snow, weather, onSnow = false, kind = 'hike', closuresLayer, range }: Options): { check: DayCheck | null; snowCm: number | null } {
  const open = useOpenPlan()
  const plan = open?.key === planKey && (!wxDay || open.plan?.day === wxDay) ? open.plan : null
  const day = plan?.day ?? (wxDay || swissToday())
  const ski = kind === 'ski' || kind === 'sledge'
  const reported = useClosuresOnWay(ski ? null : line, day, closuresLayer)
  const closures = ski ? 'unknown' : reported
  const closed = useMemo(() => (Array.isArray(closures) ? closureReasons(closures, onSnow, kind === 'ride' ? 'Route' : 'Trail') : []), [closures, onSnow, kind])
  const danger = useDangerOnWay(line, elevations ?? range ?? null, day)
  const hazards = useMemo(() => (danger && typeof danger === 'object' ? [...closed, avalancheReason(danger)] : closed), [closed, danger])
  const snowFound = useMemo(() => {
    if (snow === 'none') return 'none'
    if (!snow || !line) return null
    if (snow.day !== day) return wxDay ? null : 'none' // the picked day's is on its way; with none picked, the plan's day isn't the snow's
    return snowOnWay(snow.grid, line, elevations?.length ? heights(line, elevations) : null, SNOW_BAD) ?? 'none'
  }, [snow, line, elevations, day, wxDay])
  const deep = snowFound === 'none' ? null : snowFound
  const snowCm = deep && deep.cm
  // The strongest gust while hiking; before there's a plan, in the hours one hikes
  const file = useHours(weather?.point_key ?? null)
  const [from, to] = plan ? [plan.hike.start, plan.hike.end] : [HIKING.from * 60, HIKING.to * 60]
  const gust = useMemo(() => {
    const gusts = file && weather ? dayHours(file, weather, day, { date: '', hour: 0 }).flatMap((h) => ((h.hour + 1) * 60 > from && h.hour * 60 < to ? (h.gust ?? []) : [])) : []
    return gusts.length ? Math.max(...gusts) : null
  }, [file, weather, day, from, to])
  const bare = ski && snowCm !== null && snowCm < LEAST_SNOW ? snowCm : null
  const status = useMemo(() => dayStatus({ closures, danger, snowCm: snowFound === 'none' ? 'none' : snowCm, gust, onSnow, bare: bare !== null }), [closures, danger, snowFound, snowCm, gust, onSnow, bare])
  const sunset = useMemo(() => {
    const place = plan && sunPlace(plan.stops?.start ?? null, plan.stops?.end ?? null)
    return place ? (sunTimes(day, place.lat, place.lon)?.set ?? null) : null
  }, [plan, day])
  const snowCounts = onSnow ? null : snowCm
  const left = plan && sunset !== null ? Math.round(sunset) - Math.round(plan.hike.end) : null
  // Not where the snow, a storm, a closure or the avalanche danger already advises against it: an earlier train wouldn't make it a good day
  const late = left !== null && left < DAYLIGHT_CAUTION && !(snowCounts !== null && snowCounts >= SNOW_BAD) && !(gust !== null && gust >= GUST_BAD) && !hazards.some((r) => r.bad)
  const stopId = plan?.stops?.start?.id
  const earlier = useEarlierTrain(
    late && plan?.out && sunset !== null && stopId
      ? {
          day, origin: plan.origin, stopId, left, wanted: DAYLIGHT_CAUTION, sunset: Math.round(sunset),
          walk: plan.hike.start - minutesOf(plan.out.arrive, day), hike: plan.hike.end - plan.hike.start,
        }
      : null,
  )
  const pickOut = open?.pickOut
  const check = useMemo((): DayCheck | null => {
    const reasons = [...hazards, ...dayReasons({ snowCm: snowCounts, gust, deep, end: plan?.hike.end ?? null, sunset, bare })]
    if (!line || line.length < 2) return null
    const { trip } = earlier ?? {}
    const fix: DayFix | null = !earlier || !plan || !pickOut || left === null ? null
      : trip ? { depart: trip.depart.slice(11, 16), left: earlier.left, take: () => pickOut(trip) }
      : { depart: null, fits: hikeThatFits(Math.floor(plan.hike.time_h * 60), left, DAYLIGHT_CAUTION), word: dayWord({ kind }) }
    return { day, bad: reasons.some((r) => r.bad), reasons, fix, status }
  }, [line, plan, day, hazards, status, snowCounts, gust, deep, sunset, left, earlier, pickOut, bare, kind])
  return { check, snowCm }
}
