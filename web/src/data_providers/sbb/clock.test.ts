import { expect, it } from 'vitest'
import { swissTime } from './clock'

it('reads a time as Swiss time, in summer and winter, wherever the browser is', () => {
  expect(swissTime('2026-12-08', '07:35')).toBe(Date.UTC(2026, 11, 8, 6, 35))
  expect(swissTime('2026-07-20', '08:00')).toBe(Date.UTC(2026, 6, 20, 6, 0))
})
