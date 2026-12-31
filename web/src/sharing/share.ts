// Sharing: the system's share sheet on a phone or tablet (iOS, Android), else the link copied

import type { LonLat } from '../data_providers/swisstopo/geo'
import type { HourWeather } from '../data_providers/meteoswiss/api'
import { dayWord, type DayPlan } from '../ui/trip/calendar'
import { formatHours } from '../ui/shared/format'
import { isPhone } from '../ui/shared/platform'
import { planSoon } from '../ui/trip/openPlan'
import { shareCard } from './shareCard'

/** What a route is like along its profile, in colours: its surface, its traffic (rideShare.ts) */
export type ShareStrip = { title: string; runs: [color: string, steps: number][]; parts: { color: string; text: string }[] }

export type ShareInfo = {
  title: string
  type?: string | null // a winter trail's, in words: they need other equipment
  km?: number | null
  time_h?: number | null
  stages?: number // a long route's, in place of the time
  ascent?: number | null
  descent?: number | null
  day?: string[] // the hiking day's weather, snow and warning (shareDay.ts)
  plan?: DayPlan | null
  planKey?: string // the planner's, to wait for a plan still loading
  at?: LonLat | null // where it is, for the picture's map of Switzerland
  elevations?: number[] // its profile, for the picture (shareCard.ts)
  strips?: ShareStrip[] // under it, on its scale
  hoursOn?: (day: string) => HourWeather[] // the forecast there, for the picture's weather stripe (weatherStrip.ts)
  hikingDay?: string // its day without a plan
}

export const dayLabel = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')
export const time = (iso: string) => iso.slice(11, 16) // the API sends Swiss local time
export const changes = (n: number) => (n === 0 ? 'direct' : n === 1 ? '1 change' : `${n} changes`)

/** "Snowshoe · 14.2 km · 5 h 15 · ↑1’210 m · ↓1’040 m", what's known of it */
export const formatStats = ({ type, km, time_h, stages, ascent, descent }: ShareInfo): string =>
  [
    type,
    km != null && `${Math.round(km * 10) / 10} km`,
    time_h != null && formatHours(time_h),
    stages != null && `${stages} stages`,
    ascent != null && `↑${ascent.toLocaleString('de-CH')} m`,
    descent != null && `↓${descent.toLocaleString('de-CH')} m`,
  ].filter(Boolean).join(' · ')

/** The summary shown before a shared route's link: title, distance/time/elevation, the day, and SBB times when loaded */
export function formatShareText(info: ShareInfo): string {
  const { title, day = [], plan, strips = [] } = info
  const sbb = plan?.out
    ? [
        `SBB ${dayLabel(plan.day)}`,
        `Out: ${time(plan.out.depart)} ${plan.origin} → ${time(plan.out.arrive)} ${plan.startStop} (${changes(plan.out.transfers)})`,
        plan.back
          ? `Back: ${time(plan.back.depart)} ${plan.endStop} → ${time(plan.back.arrive)} ${plan.origin} (${changes(plan.back.transfers)})`
          : `Back: no way back after the ${dayWord(plan)}`,
      ].join('\n')
    : null
  return [title, formatStats(info), ...strips.map((s) => `${s.title}: ${s.parts.map((p) => p.text).join(', ')}`), ...day, sbb].filter(Boolean).join('\n')
}

/** iOS or Android by its name, whatever the pointer: a tablet with a trackpad, mouse or pen can say it's a fine one.
 *  An iPad calls itself a Mac, but no Mac has a touch screen. */
function isMobileSystem(): boolean {
  const { userAgent, maxTouchPoints } = navigator
  return /Android|iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
}

/** Whether Share opens the system's share sheet. Browsers have it on https (and localhost) only. */
export const hasShareSheet = (): boolean => typeof navigator.share === 'function' && (isPhone() || isMobileSystem())

/** Opens the share sheet, straight from the tap (browsers refuse it later). True when it was shown, also if it was
 *  then closed; false when there's none, it can't take this, or it failed: the caller does without. */
export async function openShareSheet(data: ShareData): Promise<boolean> {
  if (!hasShareSheet()) return false
  if (data.files && !navigator.canShare?.(data)) return false
  try {
    await navigator.share(data)
    return true
  } catch (e) {
    const { name } = e as Error
    return name === 'AbortError' || name === 'InvalidStateError' // closed, or already open (a double tap)
  }
}

/** Shares a link by the share sheet, else copies it, with the hike's picture where there's a sheet that takes it (no text then: the
 *  picture says it all), else its summary before it, when given. draw: a picture of its own (Plan's day) */
export async function shareLink(title: string, url: string, known?: ShareInfo, draw?: () => Promise<File | null>): Promise<'shared' | 'copied' | 'failed'> {
  const withCard = (known || draw) && hasShareSheet()
  // the trains too when Share is tapped before the timetable has answered; not for long: browsers open the sheet only soon after the tap
  const info = withCard && known && !known.plan && known.planKey ? { ...known, plan: await planSoon(known.planKey, 2500) } : known
  const text = info && formatShareText(info)
  const card = !withCard ? null : draw ? await draw() : info ? await shareCard(info) : null
  if (card && (await openShareSheet({ url, files: [card] }))) return 'shared'
  if (await openShareSheet(text ? { title, text, url } : { title, url })) return 'shared'
  try {
    await navigator.clipboard.writeText(text ? `${text}\n${url}` : url)
    return 'copied'
  } catch {
    return 'failed'
  }
}
