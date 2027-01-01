// Sharing: on a phone or tablet (iOS, Android) the picture and the link, by the system's share sheet; on a computer the text and the link, copied

import { formatHours } from '../ui/shared/format'
import { isPhone } from '../ui/shared/platform'
import { sharePicture, type SharePicture } from './picture'

export type ShareInfo = {
  title: string
  type?: string | null // a winter trail's or a ride's, in words: they need other equipment
  km: number
  time_h?: number
  stages?: number // a long route's, in place of the time
  ascent?: number | null
  descent?: number | null
}

const metres = (m: number) => `${m.toLocaleString('de-CH')} m`

/** "Snowshoe · 14.2 km · 5 h 15 · ↑1’210 m · ↓1’040 m", what's known of it */
export const formatStats = ({ type, km, time_h, stages, ascent, descent }: ShareInfo): string =>
  [
    type,
    `${Math.round(km * 10) / 10} km`,
    time_h != null && formatHours(time_h),
    stages != null && `${stages} stages`,
    ascent != null && `↑${metres(ascent)}`,
    descent != null && `↓${metres(descent)}`,
  ].filter(Boolean).join(' · ')

/** The summary before the link, where the picture can't go with it */
export const formatShareText = (info: ShareInfo): string => `${info.title}\n${formatStats(info)}`

/** The same for a planned day: when, from where, and what speaks against it, as its picture says */
export const formatDayText = ({ title, figures, date, times, from, warning }: { title: string; figures: string; date: string; times: string | null; from: string | null; warning: string | null }): string =>
  [title, figures, [date, times, from].filter(Boolean).join(' · '), warning].filter(Boolean).join('\n')

/** What the picture says of it (picture.ts), from the same figures as the text. about: a ride's time is a guess ("~2 h 20") */
export function pictureFigures({ type, km, time_h, stages, ascent, descent }: Omit<ShareInfo, 'title'>, about = false): Pick<SharePicture, 'figures' | 'km' | 'climbs'> {
  const long = Math.round(km * 10) / 10
  return {
    km: long,
    figures: [type, stages != null ? `${stages} stages` : time_h != null && `${about ? '~' : ''}${formatHours(time_h)}`, `${long} km`].filter(Boolean).join(' · '),
    climbs: ascent == null || descent == null ? null : `↑ ${metres(ascent)} · ↓ ${metres(descent)}`,
  }
}

/** iOS or Android by its name, whatever the pointer: a tablet with a trackpad, mouse or pen can say it's a fine one.
 *  An iPad calls itself a Mac, but no Mac has a touch screen. */
function isMobileSystem(): boolean {
  const { userAgent, maxTouchPoints } = navigator
  return /Android|iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
}

/** A computer by its name, also one with a touch screen, which can say that's its main pointer. Not Linux: an Android tablet asking
 *  for the desktop's pages says it's that */
const isComputer = (): boolean => /Windows|CrOS/.test(navigator.userAgent)

/** Whether Share opens the system's share sheet: never on a computer. Browsers have it on https (and localhost) only. */
export const hasShareSheet = (): boolean => typeof navigator.share === 'function' && (isMobileSystem() || (isPhone() && !isComputer()))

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

/** Shares a link by the share sheet, else copies it: with its picture where there's a sheet that takes it (no text then: the
 *  picture says it all), else its summary before it, when given (text: a ShareInfo's, or as it is) */
export async function shareLink(title: string, url: string, info?: ShareInfo | string, picture?: SharePicture | null): Promise<'shared' | 'copied' | 'failed'> {
  const text = typeof info === 'string' ? info : info && formatShareText(info)
  const file = picture && hasShareSheet() ? await sharePicture(picture) : null
  // A planned day its picture doesn't have (no connections yet) goes in words with it: its warning is never left out
  const words = typeof info === 'string' && !picture?.day ? { text: info } : {}
  if (file && (await openShareSheet({ ...words, url, files: [file] }))) return 'shared'
  if (await openShareSheet(text ? { title, text, url } : { title, url })) return 'shared'
  try {
    await navigator.clipboard.writeText(text ? `${text}\n${url}` : url)
    return 'copied'
  } catch {
    return 'failed'
  }
}
