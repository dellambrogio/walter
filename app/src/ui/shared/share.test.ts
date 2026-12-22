import { afterEach, describe, expect, it, vi } from 'vitest'
import { hasShareSheet, openShareSheet, shareLink } from './share'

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
})
