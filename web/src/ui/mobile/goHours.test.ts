import { expect, it } from 'vitest'
import type { HourWeather } from '../../data_providers/meteoswiss/api'
import { sunshine, whileOut, zeroLevel } from './goHours'

const hours = [8, 9, 10, 11, 12].map((hour) => ({ hour, zero: hour * 100 + 20 }) as HourWeather)

it('has the hours with some of the hike in them', () => {
  expect(whileOut(hours, { start: 9 * 60 + 49, end: 12 * 60 }).map((h) => h.hour)).toEqual([9, 10, 11])
})

it('says how the freezing level moves', () => {
  expect(zeroLevel(hours.slice(0, 2))).toBe('800–900 m')
  expect(zeroLevel(hours.slice(0, 1))).toBe('800 m')
  expect(zeroLevel([{ ...hours[0], zero: null }])).toBeNull()
})

it('adds up the sunshine', () => {
  expect(sunshine([60, 60, 59.6, 5].map((sun) => ({ ...hours[0], sun })))).toBe('3 h 05')
  expect(sunshine([{ ...hours[0], sun: 40 }])).toBe('40 min')
  expect(sunshine([{ ...hours[0], sun: null }])).toBeNull()
})
