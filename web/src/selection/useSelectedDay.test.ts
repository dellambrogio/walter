import { describe, expect, it } from 'vitest'
import { firstDay, usualDay } from './useSelectedDay'

const friday = new Date('2027-01-01T12:00:00Z')

describe('the selected day at the start', () => {
  it('is the link’s, today’s too', () => {
    expect(firstDay('2027-01-05', null, friday)).toBe('2027-01-05')
    expect(firstDay('2027-01-01', 0, friday)).toBe('2027-01-01')
  })
  it('is none without a link’s, or with one gone by, but for the usual weekday set in the settings', () => {
    expect(firstDay('', 0, friday)).toBe('2027-01-03')
    expect(firstDay('2026-12-31', null, friday)).toBe('')
    expect(usualDay(5, friday)).toBe('2027-01-01')
  })
})
