import { expect, it } from 'vitest'
import { closuresHold, wayPoints } from './ways'

it('the closures hold for two days after they were asked for', () => {
  const file = { retrieved: '2026-12-28T06:00:00Z', stages: {} }
  expect(closuresHold(file, Date.parse('2026-12-28T09:00:00Z'))).toBe(true)
  expect(closuresHold(file, Date.parse('2026-12-30T05:59:00Z'))).toBe(true)
  expect(closuresHold(file, Date.parse('2026-12-30T06:00:00Z'))).toBe(false)
  expect(closuresHold({ ...file, retrieved: '' }, Date.now())).toBe(false) // when isn't known
})

it('a way’s points each go on from the one before, with their heights', () => {
  expect(wayPoints({ way: [2_600_000, 1_200_000, 500, 520, 400, -300, 510, 640] })).toEqual([
    { at: [2_600_000, 1_200_000], low: 500, top: 520 },
    { at: [2_600_400, 1_199_700], low: 510, top: 640 },
  ])
  expect(wayPoints({ way: [] })).toEqual([])
  expect(wayPoints({ way: [2_600_000, 1_200_000, 500, 520, 400] })).toHaveLength(1) // cut off
})
