import { afterEach, describe, expect, it, vi } from 'vitest'
import { shareCard } from './shareCard'
import { formatShareText, hasShareSheet, openShareSheet, shareLink } from './share'

vi.mock('./shareCard', () => ({ shareCard: vi.fn().mockResolvedValue(null) }))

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
    const card = new File(['x'], 'walter-hike.png', { type: 'image/png' })
    vi.mocked(shareCard).mockResolvedValue(card)
    const info = { title: 'A hike', km: 10 }
    const link = { title: 'A hike', text: 'A hike\n10 km', url: 'https://x/#a' }
    const android = device(ANDROID, { canShare: () => true })
    expect(await shareLink('A hike', link.url, info)).toBe('shared')
    expect(android.share.mock.calls).toEqual([[{ url: link.url, files: [card] }]])
    const old = device(ANDROID, { canShare: () => false })
    await shareLink('A hike', link.url, info)
    expect(old.share.mock.calls).toEqual([[link]])
    const iphone = device(IPHONE, { canShare: () => true })
    await shareLink('A hike', link.url, info)
    expect(iphone.share.mock.calls).toEqual([[{ url: link.url, files: [card] }]])
    vi.mocked(shareCard).mockResolvedValue(null)
  })

  it('formats route title, length, time, ascent/descent and SBB plan at a glance', () => {
    const plan = {
      day: '2026-12-28',
      title: 'Lenk → Adelboden',
      origin: 'Zürich HB',
      startStop: 'Lenk im Simmental',
      endStop: 'Adelboden',
      out: { depart: '2026-12-28T07:02:00+01:00', arrive: '2026-12-28T09:15:00+01:00', transfers: 1, legs: [] },
      back: { depart: '2026-12-28T15:42:00+01:00', arrive: '2026-12-28T17:58:00+01:00', transfers: 2, legs: [] },
      hike: { start: 560, end: 900, lunch: 30, time_h: 5.2 },
      readyAt: 920,
      url: 'https://x/#stage=1.12',
    }
    expect(formatShareText({ title: 'Via Alpina, stage 12: Lenk → Adelboden', km: 14.23, time_h: 5.25, ascent: 1210, descent: 1040, plan })).toBe(
      `Via Alpina, stage 12: Lenk → Adelboden\n14.2 km · 5 h 15 · ↑${(1210).toLocaleString('de-CH')} m · ↓${(1040).toLocaleString('de-CH')} m\nSBB Mon 28 Dec\nOut: 07:02 Zürich HB → 09:15 Lenk im Simmental (1 change)\nBack: 15:42 Adelboden → 17:58 Zürich HB (2 changes)`,
    )
    expect(formatShareText({ title: 'By car', km: 8, plan: { ...plan, out: null, back: null } })).toBe('By car\n8 km')
    expect(formatShareText({ title: 'Hochalp Trail', type: 'Snowshoe', km: 5, time_h: 2.75, day: ['Wed 30 Dec: Sunny · 72 cm snow', 'Take care: detour'] })).toBe(
      'Hochalp Trail\nSnowshoe · 5 km · 2 h 45\nWed 30 Dec: Sunny · 72 cm snow\nTake care: detour',
    )
    expect(formatShareText({ title: 'Ski trail', km: 8, time_h: 2, ascent: undefined, descent: undefined, plan: { ...plan, out: { ...plan.out, transfers: 0 }, back: null } })).toBe(
      'Ski trail\n8 km · 2 h\nSBB Mon 28 Dec\nOut: 07:02 Zürich HB → 09:15 Lenk im Simmental (direct)\nBack: no way back after the hike',
    )
  })
})
