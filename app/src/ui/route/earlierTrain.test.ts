import { expect, it } from 'vitest'
import type { Trip } from '../../data_providers/sbb/api'
import { arriveBy, hikeThatFits, lastInTime } from './earlierTrain'

const day = '2026-12-29'
const trip = (depart: string, arrive: string, on = day): Trip => ({ depart: `${on}T${depart}:00+01:00`, arrive: `${on}T${arrive}:00+01:00`, transfers: 0, legs: [] })
const BEFORE = Date.parse('2026-12-28T12:00:00Z')

it('arrives early enough to walk, hike and have the daylight wanted', () => {
  expect(arriveBy({ day, walk: 5, hike: 420, sunset: 1007 }, 60)).toBe(1007 - 60 - 420 - 5)
})

it('takes the last connection in time, not the night ones, late ones or those gone', () => {
  const trips = [trip('00:08', '06:38'), trip('06:04', '07:40'), trip('06:34', '08:10'), trip('07:04', '08:40')]
  expect(lastInTime(trips, day, 8 * 60 + 10, BEFORE)?.depart).toContain('06:34')
  expect(lastInTime(trips, day, 7 * 60, BEFORE)).toBeNull()
  expect(lastInTime(trips, day, 8 * 60 + 10, Date.parse(`${day}T06:10:00+01:00`))?.depart).toContain('06:34')
  expect(lastInTime(trips, day, 8 * 60 + 10, Date.parse(`${day}T06:40:00+01:00`))).toBeNull()
})

it('says how long a hike would fit, to the half hour, if one of an hour does', () => {
  expect(hikeThatFits(420, -19, 60)).toBe(330) // 341 min
  expect(hikeThatFits(120, -30, 60)).toBeNull()
})
