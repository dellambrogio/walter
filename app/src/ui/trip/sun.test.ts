import { describe, expect, it } from 'vitest'
import { sunTimes } from './sun'

// Bern (46.95, 7.45); reference times from timeanddate.com
describe('sunTimes', () => {
  it('finds the winter sunrise and sunset in Swiss time', () => {
    const sun = sunTimes('2026-12-21', 46.95, 7.45)!
    expect(Math.abs(sun.rise - (8 * 60 + 12))).toBeLessThanOrEqual(3) // 08:12 CET
    expect(Math.abs(sun.set - (16 * 60 + 41))).toBeLessThanOrEqual(3) // 16:41
  })
  it('follows summer time', () => {
    const sun = sunTimes('2026-06-21', 46.95, 7.45)!
    expect(Math.abs(sun.rise - (5 * 60 + 33))).toBeLessThanOrEqual(3) // 05:33 CEST
    expect(Math.abs(sun.set - (21 * 60 + 27))).toBeLessThanOrEqual(3) // 21:27
  })
  it('gives none in polar night', () => {
    expect(sunTimes('2026-12-21', 80, 15)).toBeNull()
  })
})
