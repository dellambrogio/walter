import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { bulletinDays, commonHours, firstChoice, nearestHour, onSelectedDay, readChoice, weatherDays } from './mapWeather'

beforeEach(() => void vi.useFakeTimers({ now: new Date('2026-12-31T09:20:00Z') }))
afterEach(() => void vi.useRealTimers())

test('it starts now, or at midday on the hiking day when the forecast can reach it', () => {
  expect(firstChoice('')).toMatchObject({ day: '2026-12-31', minutes: 600, conditions: ['weather', 'sunlight', 'clouds', 'fog'] })
  expect(firstChoice('2027-01-02')).toMatchObject({ day: '2027-01-02', minutes: 720 })
  expect(firstChoice('2027-02-02').day).toBe('2026-12-31') // too far
  expect(firstChoice('2026-12-20').day).toBe('2026-12-31') // gone by
})

test('the map follows the selected day, today without one, the hour as it is', () => {
  const at = { ...firstChoice(''), minutes: 840 }
  expect(onSelectedDay(at, '2027-01-02')).toEqual({ ...at, day: '2027-01-02' })
  expect(onSelectedDay({ ...at, day: '2027-01-02' }, '')).toEqual(at)
})

test('the days go over the end of a month and the change of the clocks', () => {
  expect(weatherDays('2026-12-31')).toEqual(['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03', '2027-01-04', '2027-01-05'])
  expect(weatherDays('2027-03-27').slice(0, 3)).toEqual(['2027-03-27', '2027-03-28', '2027-03-29'])
})

test('the hour shown is the forecast’s nearest', () => {
  expect(nearestHour([8, 10, 12], 11 * 60 + 10)).toBe(12)
  expect(nearestHour([8, 10, 12], 20 * 60)).toBe(12)
  expect(nearestHour([], 600)).toBeNull()
})

test('several conditions go by the hours they all have', () => {
  expect(commonHours([[8, 10, 12], [7, 8, 9, 10, 11, 12, 13], []])).toEqual([8, 10, 12]) // the snow has none
  expect(commonHours([[], []])).toEqual([])
  expect(commonHours([[8, 10], [21, 22]])).toEqual([8, 10])
})

test('an avalanche bulletin is for the days it’s valid, never a later one', () => {
  expect(bulletinDays('2026-12-31T16:00:00Z', '2026-12-31')).toEqual(['2026-12-31'])
  expect(bulletinDays('2027-01-01T16:00:00Z', '2026-12-31')).toEqual(['2026-12-31', '2027-01-01']) // the evening's
  expect(bulletinDays('2026-12-30T16:00:00Z', '2026-12-31')).toEqual([]) // an old one
  expect(bulletinDays(null, '2026-12-31')).toEqual(['2026-12-31'])
})

test('it opens again as it was left', () => {
  const left = { conditions: ['fog', 'snow'], shadow: true, day: '2027-01-02', minutes: 840 }
  expect(readChoice(JSON.stringify(left), '2027-01-02')).toEqual(left)
  expect(readChoice(JSON.stringify(left), '')).toEqual({ ...left, day: '2026-12-31' }) // no day selected: today, not the one before
  expect(readChoice(JSON.stringify(left), '2027-01-01')).toEqual({ ...left, day: '2027-01-01' }) // the selected day
  expect(readChoice(JSON.stringify(left), '2027-02-02')).toEqual({ ...left, day: '2026-12-31' }) // too far
  expect(readChoice(JSON.stringify({ ...left, day: '2026-12-30' }), '')).toEqual({ ...left, day: '2026-12-31', minutes: 600 }) // a day gone by
  expect(readChoice(JSON.stringify({ ...left, conditions: [], shadow: false }), '')).toEqual(firstChoice('')) // nothing picked
  for (const broken of [null, '{', '3', '{"conditions":["x"]}']) expect(readChoice(broken, '')).toEqual(firstChoice(''))
})
