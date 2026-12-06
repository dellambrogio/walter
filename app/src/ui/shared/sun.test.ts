import { describe, expect, it } from 'vitest'
import { sunPosition, sunTimes } from './sun'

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

describe('sunPosition', () => {
  it('stands due south, highest, at solar noon', () => {
    const noon = sunPosition('2026-06-21', 13 * 60 + 30, 46.95, 7.45) // 13:30 CEST ≈ solar noon in Bern
    expect(Math.abs(noon.azimuth - 180)).toBeLessThan(3)
    expect(Math.abs(noon.altitude - 66.5)).toBeLessThan(1) // 90 − 46.95 + 23.44
  })
  it('rises in the south-east in winter, and is below the horizon at night', () => {
    const rise = sunPosition('2026-12-21', 8 * 60 + 12, 46.95, 7.45)
    expect(Math.abs(rise.altitude)).toBeLessThan(1.5)
    expect(rise.azimuth).toBeGreaterThan(115)
    expect(rise.azimuth).toBeLessThan(135)
    expect(sunPosition('2026-12-21', 22 * 60, 46.95, 7.45).altitude).toBeLessThan(-20)
  })
})
