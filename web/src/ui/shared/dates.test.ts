import { describe, expect, it } from 'vitest'
import { nowHour, todayIso } from './dates'

describe('dates', () => {
  it('counts days in Swiss time', () => {
    expect(todayIso(new Date('2026-12-02T23:30:00Z'))).toBe('2026-12-03') // already Thursday in Zurich
  })
  it('has the hour it is in Zurich, whole, in minutes', () => {
    expect(nowHour(new Date('2026-12-02T13:59:00Z'))).toBe(14 * 60)
    expect(nowHour(new Date('2026-07-02T22:30:00Z'))).toBe(0) // summer time, just after midnight
  })
})
