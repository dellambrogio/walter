import { expect, it } from 'vitest'
import { weatherLine } from './useRideWeather'

it("gives the forecast a ride's line with its highest and lowest point", () => {
  const profile = { step_m: 100, elevations: [500, 900, 450] }
  expect(weatherLine({ line: [[7, 47], [7.1, 47], [7.2, 47]], profile })).toEqual([[7, 47, 900], [7.1, 47, 450], [7.2, 47, 450]])
  expect(weatherLine({ line: [[7, 47]], profile: { step_m: 100, elevations: [] } })).toEqual([])
})
