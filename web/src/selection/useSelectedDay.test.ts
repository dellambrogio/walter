import { expect, it } from 'vitest'
import { firstDay, readDay } from './useSelectedDay'

const first = (link: string, kept?: string) => firstDay(new URLSearchParams(link), kept, new Date('2027-01-01T12:00:00Z'))

it('no day is selected at the start, but for a link’s to a hike on its day', () => {
  expect(first('')).toBe('')
  expect(first('activity=hiking&wxd=2027-01-05')).toBe('')
  expect(first('stage=1.05&wxd=2026-12-31')).toBe('') // gone by
  expect(first('stage=1.05&wxd=2027-01-05')).toBe('2027-01-05')
  expect(first('ride=cycling.8.3&wxd=2027-01-01')).toBe('2027-01-01')
})

it('the day kept is there again, a link’s before it', () => {
  expect(first('', '2027-01-04')).toBe('2027-01-04')
  expect(first('stage=1.05&wxd=2027-01-05', '2027-01-04')).toBe('2027-01-05')
})

it('a day kept counts until it has gone by, and nothing broken does', () => {
  expect(['2027-01-04', '2027-01-01', '2026-12-31', 'soon', '', null].map((raw) => readDay(raw, '2027-01-01'))).toEqual(['2027-01-04', '2027-01-01', '', '', '', ''])
})
