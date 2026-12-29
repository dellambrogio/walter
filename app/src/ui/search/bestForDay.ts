// The sort "Best for this day": how well a hike suits the hiking day, and why in a few words. First what speaks against it, by the
// panel's own limits (route/dayCheck.ts): snow, closures, avalanche danger, an end near sunset or after it; then its weather, the views
// along it, how far it is and its length. Rougher than the panel: a rough line for the avalanche danger, and no timetable for the end.

import type { StageSummary } from '../../data_providers/swissmobility/api'
import type { DayWeather, Weather } from '../../data_providers/meteoswiss/api'
import { dayFor, icon, meets, sky, summary, temp } from '../../data_providers/meteoswiss/weather'
import { CHECKED, DAYLIGHT_CAUTION, dayReasons, type Checked, type DayReason } from '../route/dayCheck'
import { WINTER } from '../shared/levels'
import { SWISS_MIDDLE, sunTimes } from '../shared/sun'
import { isConnector, type LayerTests } from './filters'

/** What's known of the hikes on the day; hazards: the closures and the avalanche danger on the way; views: its panorama score;
 *  missing: what isn't known of any hike, said once over the list; unknown: of this one alone */
export type DayTests = LayerTests & {
  hazards?: (s: StageSummary) => DayReason[]
  views?: (s: StageSummary) => number | null
  missing?: Checked[]
  unknown?: (s: StageSummary) => Checked[]
}

// How much each part weighs, among hikes with the same warning (none, Take care, Not advised)
const WEATHER = 40
const VIEWS = 25
const NEAR = 20
const OUTING = 15
/** The panorama score (0 to 100, data/viewpoint/panorama.py) that's as good as it gets here: the best 3 in 100 */
const FULL_VIEWS = 70
/** …and from which it's said: the best 20 in 100 */
const GREAT_VIEWS = 45
/** Weather from which one sees them: partly sunny */
const CLEAR = 0.55
/** Straight line, km: from here on further away makes no difference */
const FAR_KM = 150
/** Hours from which a walk is a real outing; shorter ones score less */
const OUTING_H = 1
/** Minutes of sunshine in the hiking hours (8:00 to 18:00) that are the most there can be */
const FULL_SUN_MIN = 600

/** Without a start station a hike starts at 9:00, as in the Flyover */
const START = 9 * 60
/** Door to trail from the start station: this many minutes, and the straight line at this speed */
const CHANGES_MIN = 30
const TRAVEL_KMH = 50

export type DayFit = { warning: 0 | 1 | 2; score: number; sky: string | null; why: string; unchecked: boolean } // sky: the weather in a word, why: the rest of the reasons; warning: 0 none, 1 Take care, 2 Not advised; unchecked: something isn't known of this hike

type Options = { weather: Weather | null; day: string; tests: DayTests; awayKm: number | null; outing: Outing }
/** leave: from the start station, lunch: the break; minutes (since midnight) */
export type Outing = { leave: number; lunch: number }

/** The weather there, 0 (wet) to 1 (sunny), and in a word; null without a forecast */
function weatherFit(s: { id: string }, weather: Weather | null, day: string): { fit: number; word: string } | null {
  const d = dayFor(weather, s.id, day)
  if (!weather || !d) return null
  if (!meets(['dry'], weather, s.id, day)) {
    // no amount known, and nothing wet drawn: not known, rather than wet
    const seen = sky(d)
    if (d.precip_mm === null && seen !== 'rain' && seen !== 'snow') return null
    return { fit: 0, word: seen === 'snow' ? 'Snowfall' : 'Wet' }
  }
  // the hours of sunshine tell apart those with the same word
  const more = 0.2 * Math.min((d.sun_min ?? 0) / FULL_SUN_MIN, 1)
  if (meets(['sunny'], weather, s.id, day)) return { fit: 0.8 + more, word: 'Sunny' }
  return sky(d) === 'sun' || sky(d) === 'partly' ? { fit: 0.55 + more, word: 'Partly sunny' } : { fit: 0.3 + more, word: 'Dry' }
}

/** The day's weather in the list's word, "Partly sunny"; null without a forecast */
export const skyWord = (weather: Weather | null, id: string, day: string): string | null => weatherFit({ id }, weather, day)?.word ?? null

/** About when the hike ends, minutes since midnight: the timetable can't be asked for a thousand hikes */
export function roughEnd({ time_h, station_km }: Pick<StageSummary, 'time_h' | 'station_km'>, { leave, lunch }: Outing): number {
  const start = station_km === null ? START : leave + CHANGES_MIN + (station_km / TRAVEL_KMH) * 60
  return start + time_h * 60 + lunch
}

function daylight(s: StageSummary, day: string, outing: Outing): DayReason | null {
  const sunset = sunTimes(day, SWISS_MIDDLE.lat, SWISS_MIDDLE.lon)?.set
  if (sunset === undefined) return null
  const left = sunset - roughEnd(s, outing)
  if (left >= DAYLIGHT_CAUTION) return null
  return left < 0 ? { bad: true, text: 'Would end after sunset', short: 'ends after sunset' } : { bad: false, text: 'Would end near sunset', short: 'ends near sunset' }
}

export const FOGGY = 'Fog or low cloud'

/** A hike's day in one line of the list: "☀️ Sunny, −2…6 °C · no snow"; in the other orders, without a fit, "☀️ 0 mm · −2…6 °C".
 *  day: its forecast, null when it has none, undefined when no day of the forecast is picked */
export function dayLine(day: DayWeather | null | undefined, fit?: Pick<DayFit, 'sky' | 'why'>): string {
  if (!fit) return day ? summary(day) : day === null ? 'No forecast' : ''
  const temps = day && day.tmin !== null && day.tmax !== null ? `${temp(day.tmin)}…${temp(day.tmax)} °C` : null
  const mark = fit.sky === FOGGY ? '🌫' : day && icon(day) // no sun beside the fog
  const weather = fit.sky ? [[mark, fit.sky].filter(Boolean).join(' '), temps].filter(Boolean).join(', ') : day ? summary(day) : day === null ? 'No forecast' : ''
  const line = [weather, fit.why].filter(Boolean).join(' · ')
  return line.charAt(0).toUpperCase() + line.slice(1)
}

export function dayFit(s: StageSummary, { weather, day, tests, awayKm, outing }: Options): DayFit {
  const why: string[] = []
  const wx = weatherFit(s, weather, day)
  const above = tests.fog ? tests.fog(s) : null
  // Under the fog or the clouds the sun the forecast promises doesn't reach the hike
  const grey = above === false && wx?.fit !== 0
  const inWords = grey ? FOGGY : (wx?.word ?? null)
  const weatherScore = grey ? Math.min(wx?.fit ?? 0.5, 0.2) : (wx?.fit ?? 0.5) // not known: in the middle

  const panorama = tests.views?.(s) ?? null
  const views = panorama === null ? 0.5 : Math.min(panorama / FULL_VIEWS, 1) // not known: in the middle
  if (panorama !== null && panorama >= GREAT_VIEWS && weatherScore >= CLEAR) why.push('great views')

  const cm = tests.snow?.(s) ?? null
  const onSnow = WINTER.includes(s.level) // snow is what it's for
  const [snow] = onSnow ? [] : dayReasons({ snowCm: cm, end: null, sunset: null })
  if (snow) why.push(snow.short)
  else if (cm !== null) why.push(cm < 1 ? 'no snow' : `${Math.round(cm)} cm snow`)

  const late = daylight(s, day, outing)
  const others = [...(tests.hazards?.(s) ?? []), ...(late ? [late] : [])]
  why.push(...new Set(others.map((r) => r.short)))
  const against = [...(snow ? [snow] : []), ...others]

  const unknown = [...(tests.unknown?.(s) ?? []), ...(tests.snow && cm === null && !onSnow ? ['snow' as const] : [])]
  if (unknown.length) why.push(`${unknown.map((u) => CHECKED[u]).join(', ')} not checked`)

  if (s.time_h < OUTING_H) why.push('short walk')

  const near = awayKm === null ? 0 : 1 - Math.min(awayKm, FAR_KM) / FAR_KM
  const long = Math.min(s.time_h / OUTING_H, 1)
  return {
    warning: !against.length ? 0 : against.some((r) => r.bad) ? 2 : 1,
    // the views count as far as the weather lets one see them
    score: WEATHER * weatherScore + VIEWS * views * weatherScore + NEAR * near + OUTING * long,
    sky: inWords,
    why: why.join(' · '),
    unchecked: unknown.length > 0,
  }
}

/** The best first: without a warning (what couldn't be checked after what was), then by score; the connecting paths last, as in the other sorts */
export function compareFit(a: { s: StageSummary; fit: DayFit }, b: { s: StageSummary; fit: DayFit }): number {
  return Number(isConnector(a.s)) - Number(isConnector(b.s)) || a.fit.warning - b.fit.warning || Number(a.fit.unchecked) - Number(b.fit.unchecked) || b.fit.score - a.fit.score
}
