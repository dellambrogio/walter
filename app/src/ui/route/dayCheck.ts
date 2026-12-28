// Is the hike a good idea on the day picked? What speaks against it, from the snow on its way and the hour it ends:
// the warning at the top of a hike's panel (DayWarning.tsx). Whichever layers are on. Closures and avalanche danger aren't
// in it, so nothing found is no "all clear": then there is no warning, and nothing says the hike is fine.

import { useMemo } from 'react'
import { lineSnow, type SnowGrid } from '../../data_providers/meteoswiss/api'
import { formatHours } from '../shared/format'
import { sunPlace, sunTimes } from '../shared/sun'
import { useOpenPlan } from '../trip/openPlan'

/** Snow on a summer trail, cm: from here on it slows and hides the way… */
export const SNOW_CAUTION = 10
/** …and from here on it's no hike any more */
export const SNOW_BAD = 30
/** Minutes of daylight left at the end, under which there's little to spare */
export const DAYLIGHT_CAUTION = 60

export type DayReason = { bad: boolean; text: string; short: string }
export type DayCheck = { day: string; bad: boolean; reasons: DayReason[] }
/** A day's snow grid, as the forecast has it */
export type DaySnow = { day: string; grid: SnowGrid }

/** As exact as a ~1 km model is: deep snow to the nearest 10 cm */
const about = (cm: number) => (cm >= 50 ? Math.round(cm / 10) * 10 : Math.round(cm))

const span = (minutes: number) => (minutes < 60 ? `${minutes} min` : formatHours(minutes / 60))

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

type Options = {
  planKey: string // the panel's planner's: its hike's end
  wxDay: string // the hiking day; '': the plan's
  line: [number, number][] | null // lon, lat
  snow: DaySnow | null
  onSnow?: boolean // a snowshoe or winter hiking trail: snow is what it's for
}

/** The open hike's check, with the most snow on its way that day (null: not known) */
export function useDayCheck({ planKey, wxDay, line, snow, onSnow = false }: Options): { check: DayCheck | null; snowCm: number | null } {
  const open = useOpenPlan()
  const plan = open?.key === planKey && (!wxDay || open.plan?.day === wxDay) ? open.plan : null
  const day = plan?.day ?? wxDay
  const snowCm = useMemo(() => (snow && line && snow.day === day ? lineSnow(snow.grid, line) : null), [snow, line, day])
  const check = useMemo(() => {
    const place = plan && sunPlace(plan.stops?.start ?? null, plan.stops?.end ?? null)
    const sunset = place ? (sunTimes(day, place.lat, place.lon)?.set ?? null) : null
    const reasons = dayReasons({ snowCm: onSnow ? null : snowCm, end: plan?.hike.end ?? null, sunset })
    return reasons.length ? { day, bad: reasons.some((r) => r.bad), reasons } : null
  }, [plan, day, snowCm, onSnow])
  return { check, snowCm }
}
