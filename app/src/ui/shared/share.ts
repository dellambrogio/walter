// Sharing: the system's share sheet on a phone or tablet (iOS, Android), else the link copied

import type { DayPlan } from '../trip/calendar'
import { formatHours } from './format'
import { isPhone } from './platform'

export type ShareInfo = {
  title: string
  type?: string | null // a winter trail's, in words: they need other equipment
  km?: number | null
  time_h?: number | null
  ascent?: number | null
  descent?: number | null
  day?: string[] // the hiking day's weather, snow and warning (route/shareDay.ts)
  plan?: DayPlan | null
}

const dayLabel = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '')
const time = (iso: string) => iso.slice(11, 16) // the API sends Swiss local time
const changes = (n: number) => (n === 0 ? 'direct' : n === 1 ? '1 change' : `${n} changes`)

/** The summary shown before a shared route's link: title, distance/time/elevation, the day, and SBB times when loaded */
export function formatShareText({ title, type, km, time_h, ascent, descent, day = [], plan }: ShareInfo): string {
  const stats = [
    type,
    km != null && `${Math.round(km * 10) / 10} km`,
    time_h != null && formatHours(time_h),
    ascent != null && `↑${ascent.toLocaleString('de-CH')} m`,
    descent != null && `↓${descent.toLocaleString('de-CH')} m`,
  ].filter(Boolean)
  const sbb = plan
    ? [
        `SBB ${dayLabel(plan.day)}`,
        `Out: ${time(plan.out.depart)} ${plan.origin} → ${time(plan.out.arrive)} ${plan.startStop} (${changes(plan.out.transfers)})`,
        plan.back
          ? `Back: ${time(plan.back.depart)} ${plan.endStop} → ${time(plan.back.arrive)} ${plan.origin} (${changes(plan.back.transfers)})`
          : 'Back: no way back after the hike',
      ].join('\n')
    : null
  return [title, stats.length ? stats.join(' · ') : null, ...day, sbb].filter(Boolean).join('\n')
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

/** Shares a link by the share sheet, else copies it (with `text` before the link when given) */
export async function shareLink(title: string, url: string, text?: string): Promise<'shared' | 'copied' | 'failed'> {
  if (await openShareSheet(text ? { title, text, url } : { title, url })) return 'shared'
  try {
    await navigator.clipboard.writeText(text ? `${text}\n${url}` : url)
    return 'copied'
  } catch {
    return 'failed'
  }
}
