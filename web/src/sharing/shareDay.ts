// The day in a shared hike's text: its weather and snow in the words of the list (search/bestForDay.ts), and the panel's warning
// (dayCheck.ts), so who gets the link knows it too.

import type { Weather } from '../data_providers/meteoswiss/api'
import { dayFor } from '../data_providers/meteoswiss/weather'
import { dayLine, FOGGY, skyWord } from '../ui/search/bestForDay'
import { SNOW_CAUTION, type DayCheck } from '../ui/route/dayCheck'

type Options = {
  id: string // the hike's in the forecast
  weather: Weather | null
  day: string // the hiking day; '': the check's
  inFog?: boolean
  check: DayCheck | null
  snowCm: number | null
}

/** "Wed 30 Dec: ⛅ Partly sunny, −4…5 °C · 72 cm snow", and "Not advised: trail closed" below it; nothing without a day or anything known */
export function shareDay({ id, weather, day: picked, inFog = false, check, snowCm }: Options): string[] {
  const day = check?.day ?? picked
  if (!day) return []
  const forecast = dayFor(weather, id, day)
  const warned = !!check?.reasons.length
  const snow = snowCm === null ? '' : snowCm < 1 ? 'no snow' : `${Math.round(snowCm)} cm snow`
  // not twice: a warning about the snow has its depth
  const why = warned && check.reasons.some((r) => r.short.endsWith('cm snow')) && (snowCm ?? 0) >= SNOW_CAUTION ? '' : snow
  const line = forecast || why ? dayLine(forecast ?? undefined, { sky: inFog ? FOGGY : skyWord(weather, id, day), why }) : ''
  const label = new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')
  const warning = warned ? `${check.bad ? 'Not advised' : 'Take care'}: ${[...new Set(check.reasons.map((r) => r.short))].join(' · ')}` : ''
  if (!line) return warning ? [`${label}: ${warning}`] : []
  return [`${label}: ${line}`, ...(warning ? [warning] : [])]
}
