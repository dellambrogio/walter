// The weather of the hike's or ride's hours as a stripe under the profile of its shared picture (shareCard.ts), in the plan's colours
// (its symbols, over Plan’s steps: ui/mobile/DayStrip.tsx), but snowfall white, not as the rain: here each colour is named

import type { HourWeather } from '../data_providers/meteoswiss/api'
import { symbolSky, type Sky } from '../data_providers/meteoswiss/weather'
import { hhmm } from '../data_providers/sbb/clock'
import type { DayPlan } from '../ui/trip/calendar'
import { START } from '../ui/search/bestForDay'
import type { ShareStrip } from './share'

const LOOK: Record<Sky, { color: string; text: string }> = {
  sun: { color: '#ffcc00', text: 'Sunny' },
  partly: { color: '#ffe88a', text: 'Partly sunny' },
  cloud: { color: '#8fc1ee', text: 'Cloudy' },
  rain: { color: '#85858a', text: 'Rain' },
  snow: { color: '#f0efec', text: 'Snowfall' },
}
const UNKNOWN = '#3a3a38' // an hour without a forecast

/** From when the hike starts to when it ends, by the plan, else from about when hikes start, with those times in its title;
 *  null without a forecast then */
export function weatherStrip(hours: HourWeather[], plan: Pick<DayPlan, 'hike'> | null | undefined, time_h: number): ShareStrip | null {
  const start = plan?.hike.start ?? START
  const end = plan?.hike.end ?? START + Math.round(time_h * 60)
  const runs: [string, number][] = []
  const seen = new Set<Sky>()
  for (let from = start; from < end; ) {
    const hour = Math.floor(from / 60)
    const to = Math.min((hour + 1) * 60, end)
    const symbol = hours.find((h) => h.hour === hour)?.symbol ?? null
    const sky = symbol === null ? null : symbolSky(symbol)
    if (sky) seen.add(sky)
    const color = sky ? LOOK[sky].color : UNKNOWN
    const last = runs[runs.length - 1]
    if (last?.[0] === color) last[1] += to - from
    else runs.push([color, to - from])
    from = to
  }
  if (!seen.size) return null
  return { title: plan ? 'Weather' : `Weather ${hhmm(start)}–${hhmm(end)}`, runs, parts: [...seen].map((sky) => LOOK[sky]) }
}
