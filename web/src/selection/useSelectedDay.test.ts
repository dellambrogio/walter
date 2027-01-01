import { expect, it } from 'vitest'
import { firstDay } from './useSelectedDay'

const first = (link: string) => firstDay(new URLSearchParams(link), new Date('2027-01-01T12:00:00Z'))

it('no day is selected at the start, but for a link’s to a hike on its day', () => {
  expect(first('')).toBe('')
  expect(first('activity=hiking&wxd=2027-01-05')).toBe('')
  expect(first('stage=1.05&wxd=2026-12-31')).toBe('') // gone by
  expect(first('stage=1.05&wxd=2027-01-05')).toBe('2027-01-05')
  expect(first('ride=cycling.8.3&wxd=2027-01-01')).toBe('2027-01-01')
})
