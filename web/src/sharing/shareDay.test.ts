import { expect, it } from 'vitest'
import type { DayWeather, Weather } from '../data_providers/meteoswiss/api'
import type { DayCheck } from '../ui/route/dayCheck'
import { shareDay } from './shareDay'

const DAY = '2026-12-30'
const sun: DayWeather = { symbol: 1, precip_mm: 0, chance: 0, sun_min: 400, tmin: -4, tmax: 5 }
const weather = { run: '', dates: [DAY], stages: { a: { days: [sun] } } } as unknown as Weather
const status = { found: [], asking: [], unchecked: [] }
const check = (bad: boolean, ...short: string[]): DayCheck => ({ day: DAY, bad, reasons: short.map((s) => ({ bad, text: s, short: s })), fix: null, status })
const hike = { id: 'a', weather, day: DAY, check: check(false), snowCm: 72 }

it('says the day as the list does', () => {
  expect(shareDay(hike)).toEqual([expect.stringMatching(/^Wed 30 Dec: \S+ Sunny, −4…5 °C · 72 cm snow$/)])
  expect(shareDay({ ...hike, inFog: true, snowCm: 0 })).toEqual(['Wed 30 Dec: 🌫 Fog or low cloud, −4…5 °C · no snow'])
})

it('passes the warning on, the snow once', () => {
  const lines = shareDay({ ...hike, check: check(true, 'trail closed', '70 cm snow') })
  expect(lines[0]).toMatch(/°C$/)
  expect(lines[1]).toBe('Not advised: trail closed · 70 cm snow')
  expect(shareDay({ ...hike, check: check(false, 'detour') })[1]).toBe('Take care: detour')
  expect(shareDay({ ...hike, weather: null, snowCm: null, check: check(false, 'detour') })).toEqual(['Wed 30 Dec: Take care: detour'])
})

it('says nothing it does not know', () => {
  expect(shareDay({ ...hike, weather: null, snowCm: null })).toEqual([])
  expect(shareDay({ ...hike, day: '', check: null })).toEqual([])
})
