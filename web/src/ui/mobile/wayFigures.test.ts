import { expect, it } from 'vitest'
import type { HourWeather } from '../../data_providers/meteoswiss/api'
import { wayFigures } from './wayFigures'

const hour = (h: Partial<HourWeather>) => ({ low: null, top: null, rain: null, chance: null, sun: null, gust: null, ...h }) as HourWeather

it('takes the extremes and the sums, and says what isn’t known', () => {
  const hours = [hour({ low: 3, top: -3, rain: 0.5, chance: 40, gust: 20 }), hour({ low: 5, top: -1, rain: 1, chance: 80, gust: 35 }), hour({})]
  expect(wayFigures(hours)).toEqual({ low: -3, high: 5, rain: 1.5, chance: 80, sun: null, gust: 35 })
})
