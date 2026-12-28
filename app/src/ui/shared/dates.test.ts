import { describe, expect, it } from 'vitest'
import { nextWeekday, nowHour, todayIso, tomorrowIso, WEEKDAYS } from './dates'

describe('dates', () => {
  const wednesday = new Date('2026-12-02T10:00:00Z')
  it('finds the next date on a weekday, today included', () => {
    expect(nextWeekday(3, wednesday)).toBe('2026-12-02') // Wednesday: today
    expect(nextWeekday(6, wednesday)).toBe('2026-12-05') // Saturday
    expect(nextWeekday(2, wednesday)).toBe('2026-12-08') // Tuesday: next week
  })
  it('counts days in Swiss time', () => {
    expect(todayIso(new Date('2026-12-02T23:30:00Z'))).toBe('2026-12-03') // already Thursday in Zurich
    expect(nextWeekday(4, new Date('2026-12-02T23:30:00Z'))).toBe('2026-12-03')
  })
  it('finds tomorrow, in Swiss time and over a year\'s end', () => {
    expect(tomorrowIso(wednesday)).toBe('2026-12-03')
    expect(tomorrowIso(new Date('2026-12-02T23:30:00Z'))).toBe('2026-12-04')
    expect(tomorrowIso(new Date('2026-12-31T10:00:00Z'))).toBe('2027-01-01')
  })
  it('has the hour it is in Zurich, whole, in minutes', () => {
    expect(nowHour(new Date('2026-12-02T13:59:00Z'))).toBe(14 * 60)
    expect(nowHour(new Date('2026-07-02T22:30:00Z'))).toBe(0) // summer time, just after midnight
  })
  it('lists the weekdays Monday first', () => {
    expect(WEEKDAYS.map((w) => w.name)).toEqual(['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'])
  })
})
