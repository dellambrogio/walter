// Sharing: the system's share sheet on a phone or tablet (iOS, Android), else the link copied

import { isPhone } from './platform'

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

/** Shares a link by the share sheet, else copies it */
export async function shareLink(title: string, url: string): Promise<'shared' | 'copied' | 'failed'> {
  if (await openShareSheet({ title, url })) return 'shared'
  try {
    await navigator.clipboard.writeText(url)
    return 'copied'
  } catch {
    return 'failed'
  }
}
