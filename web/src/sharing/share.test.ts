import { afterEach, describe, expect, it, vi } from 'vitest'
import { sharePicture, type SharePicture } from './picture'
import { formatShareText, hasShareSheet, openShareSheet, pictureFigures, shareLink } from './share'

vi.mock('./picture', () => ({ sharePicture: vi.fn().mockResolvedValue(null) }))

const ANDROID = 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 Chrome/140.0.0.0 Mobile Safari/537.36'
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Safari/604.1'
const MAC = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15'

function device(userAgent: string, more: object = {}) {
  const share = vi.fn().mockResolvedValue(undefined)
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { userAgent, maxTouchPoints: 0, share, clipboard: { writeText }, ...more })
  return { share, writeText }
}
const failing = (name: string) => vi.fn().mockRejectedValue(Object.assign(new Error(name), { name }))

afterEach(() => vi.unstubAllGlobals())

describe('share', () => {
  it('opens the share sheet on Android, iPhone and iPad, not on a Mac', () => {
    device(ANDROID)
    expect(hasShareSheet()).toBe(true)
    device(IPHONE)
    expect(hasShareSheet()).toBe(true)
    device(MAC, { maxTouchPoints: 5 }) // an iPad
    expect(hasShareSheet()).toBe(true)
    device(MAC)
    expect(hasShareSheet()).toBe(false)
  })

  it('shares the link on a phone, copies it on a computer', async () => {
    const phone = device(ANDROID)
    expect(await shareLink('A hike', 'https://x/#a')).toBe('shared')
    expect(phone.share).toHaveBeenCalledWith({ title: 'A hike', url: 'https://x/#a' })
    expect(phone.writeText).not.toHaveBeenCalled()
    const mac = device(MAC)
    expect(await shareLink('A hike', 'https://x/#a')).toBe('copied')
    expect(mac.share).not.toHaveBeenCalled()
  })

  it('copies the link when the sheet fails, not when it is closed', async () => {
    const closed = device(IPHONE, { share: failing('AbortError') })
    expect(await shareLink('A hike', 'https://x/#a')).toBe('shared')
    expect(closed.writeText).not.toHaveBeenCalled()
    const refused = device(IPHONE, { share: failing('NotAllowedError') })
    expect(await shareLink('A hike', 'https://x/#a')).toBe('copied')
    expect(refused.writeText).toHaveBeenCalledWith('https://x/#a')
  })

  it('says a phone without the sheet or the clipboard (plain http) failed', async () => {
    device(ANDROID, { share: undefined, clipboard: undefined })
    expect(await shareLink('A hike', 'http://x/#a')).toBe('failed')
  })

  it('does not share a file the browser cannot take', async () => {
    const { share } = device(ANDROID, { canShare: () => false })
    expect(await openShareSheet({ files: [new File(['x'], 'a.gpx')] })).toBe(false)
    expect(share).not.toHaveBeenCalled()
  })

  it('includes summary text before the link when sharing or copying', async () => {
    const phone = device(ANDROID)
    expect(await shareLink('A hike', 'https://x/#a', { title: 'A hike', km: 10 })).toBe('shared')
    expect(phone.share).toHaveBeenCalledWith({ title: 'A hike', text: 'A hike\n10 km', url: 'https://x/#a' })
    const mac = device(MAC)
    expect(await shareLink('A hike', 'https://x/#a', { title: 'A hike', km: 10 })).toBe('copied')
    expect(mac.writeText).toHaveBeenCalledWith('A hike\n10 km\nhttps://x/#a')
  })

  it('sends the picture and the link, no text, on Android and iPhone; the text and the link when it cannot', async () => {
    const card = new File(['x'], 'walter-route.png', { type: 'image/png' })
    vi.mocked(sharePicture).mockResolvedValue(card)
    const info = { title: 'A hike', km: 10 }
    const picture = { title: 'A hike' } as SharePicture
    const link = { title: 'A hike', text: 'A hike\n10 km', url: 'https://x/#a' }
    const android = device(ANDROID, { canShare: () => true })
    expect(await shareLink('A hike', link.url, info, picture)).toBe('shared')
    expect(android.share.mock.calls).toEqual([[{ url: link.url, files: [card] }]])
    const old = device(ANDROID, { canShare: () => false })
    await shareLink('A hike', link.url, info, picture)
    expect(old.share.mock.calls).toEqual([[link]])
    const iphone = device(IPHONE, { canShare: () => true })
    await shareLink('A hike', link.url, info, picture)
    expect(iphone.share.mock.calls).toEqual([[{ url: link.url, files: [card] }]])
    vi.mocked(sharePicture).mockResolvedValue(null)
  })

  it('formats title, length, time, ascent and descent at a glance', () => {
    expect(formatShareText({ title: 'Lenk → Adelboden', km: 14.23, time_h: 5.25, ascent: 1210, descent: 1040 })).toBe(
      `Lenk → Adelboden\n14.2 km · 5 h 15 · ↑${(1210).toLocaleString('de-CH')} m · ↓${(1040).toLocaleString('de-CH')} m`,
    )
    expect(formatShareText({ title: 'Hochalp Trail', type: 'Snowshoe', km: 5, time_h: 2.75 })).toBe('Hochalp Trail\nSnowshoe · 5 km · 2 h 45')
    expect(formatShareText({ title: '6 Graubünden-Route', km: 155, stages: 7 })).toBe('6 Graubünden-Route\n155 km · 7 stages')
  })

  it('gives the picture its figures: a ride’s time is a guess, a long route has its stages', () => {
    expect(pictureFigures({ type: 'Cycling', km: 30, time_h: 2.33, ascent: 240, descent: 210 }, true)).toEqual({ km: 30, figures: 'Cycling · ~2 h 20 · 30 km', climbs: '↑ 240 m · ↓ 210 m' })
    expect(pictureFigures({ km: 155, stages: 7 }, true)).toEqual({ km: 155, figures: '7 stages · 155 km', climbs: null })
  })
})
