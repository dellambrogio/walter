import { expect, it } from 'vitest'
import type { HourWeather } from '../data_providers/meteoswiss/api'
import { weatherStrip } from './weatherStrip'

const hour = (hour: number, symbol: number | null): HourWeather =>
  ({ hour, symbol, low: 0, top: 0, rain: 0, rain_max: 0, chance: 0, sun: 0, gust: 0, zero: 0 })
const plan = (start: number, end: number) => ({ hike: { start, end, lunch: 30, time_h: 2 } })

it('gives the hike its hours by their sky, from its start to its end', () => {
  const strip = weatherStrip([hour(8, 5), hour(9, 1), hour(10, 1), hour(11, 8)], plan(9 * 60 + 20, 11 * 60 + 30), 2)
  expect(strip).toEqual({
    title: 'Weather',
    runs: [['#ffcc00', 100], ['#f0efec', 30]],
    parts: [{ color: '#ffcc00', text: 'Sunny' }, { color: '#f0efec', text: 'Snowfall' }],
  })
})

it('leaves hours without a forecast grey, and says its times without a plan', () => {
  expect(weatherStrip([hour(9, 1)], plan(9 * 60, 11 * 60), 2)?.runs).toEqual([['#ffcc00', 60], ['#3a3a38', 60]])
  expect(weatherStrip([8, 9, 10, 11, 12].map((h) => hour(h, 1)), null, 1)?.title).toMatch(/^Weather \d\d:\d\d–\d\d:\d\d$/)
  expect(weatherStrip([], plan(9 * 60, 11 * 60), 2)).toBeNull()
  expect(weatherStrip([hour(9, null)], plan(9 * 60, 11 * 60), 2)).toBeNull()
})
