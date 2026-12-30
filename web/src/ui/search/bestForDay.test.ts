import { describe, expect, it } from 'vitest'
import type { StageSummary } from '../../data_providers/swissmobility/api'
import type { DayWeather, Weather } from '../../data_providers/meteoswiss/api'
import { compareFit, dayFit, dayLine, roughEnd, type DayTests } from './bestForDay'

const DAY = '2026-12-30'
const stage = (id: string, other: Partial<StageSummary> = {}) =>
  ({ id, level: 'regional', from_name: 'A', to_name: 'B', time_h: 3, station_km: 40, ...other }) as StageSummary
const sun: DayWeather = { symbol: 1, precip_mm: 0, chance: 0, sun_min: 400, tmin: 0, tmax: 8 }
const rain: DayWeather = { symbol: 9, precip_mm: 6, chance: 90, sun_min: 0, tmin: 0, tmax: 8 }
const cloud: DayWeather = { symbol: 5, precip_mm: 0, chance: 10, sun_min: 0, tmin: 0, tmax: 8 }
const forecast = (days: Record<string, DayWeather | null>) =>
  ({ run: '', dates: [DAY], stages: Object.fromEntries(Object.entries(days).map(([id, d]) => [id, { days: [d] }])) }) as unknown as Weather

const outing = { leave: 8 * 60, lunch: 30 }
const fitOf = (s: StageSummary, weather: Weather | null, tests: DayTests = {}) => dayFit(s, { weather, day: DAY, tests, awayKm: s.station_km, outing })
const order = (stages: StageSummary[], weather: Weather | null, tests: DayTests = {}) =>
  stages.map((s) => ({ s, fit: fitOf(s, weather, tests) })).sort(compareFit).map(({ s }) => s.id)

describe('best for this day', () => {
  it('puts the sunny before the grey before the wet', () => {
    expect(order([stage('wet'), stage('grey'), stage('sunny')], forecast({ wet: rain, grey: cloud, sunny: sun }))).toEqual(['sunny', 'grey', 'wet'])
  })

  it('puts more sunshine first among the partly sunny', () => {
    const partly = (sun_min: number): DayWeather => ({ ...cloud, symbol: 3, sun_min })
    expect(order([stage('less'), stage('more')], forecast({ less: partly(30), more: partly(150) }))).toEqual(['more', 'less'])
  })

  it('puts any warning after none, whatever the weather', () => {
    const cm: Record<string, number> = { deep: 60, some: 15, clear: 0 }
    const tests = { snow: (s: StageSummary) => cm[s.id] }
    expect(order([stage('deep'), stage('some'), stage('clear')], forecast({ deep: sun, some: sun, clear: rain }), tests)).toEqual(['clear', 'some', 'deep'])
  })

  it('takes snow as no warning on a winter trail', () => {
    expect(fitOf(stage('w', { level: 'winter' }), null, { snow: () => 60 })).toMatchObject({ warning: 0, why: '60 cm snow' })
    expect(fitOf(stage('h'), null, { snow: () => 60 }).warning).toBe(2)
  })

  it('counts no sun under the fog', () => {
    const tests = { fog: (s: StageSummary) => s.id === 'above' }
    const weather = forecast({ under: sun, above: sun })
    expect(order([stage('under'), stage('above')], weather, tests)).toEqual(['above', 'under'])
    expect(fitOf(stage('under'), weather, tests)).toMatchObject({ sky: 'Fog or low cloud', why: '' })
  })

  it('prefers the near, and a real outing to a short loop', () => {
    expect(order([stage('far', { station_km: 140 }), stage('near', { station_km: 10 })], null)).toEqual(['near', 'far'])
    expect(order([stage('loop', { time_h: 0.2 }), stage('hike')], null)).toEqual(['hike', 'loop'])
  })

  it('puts the closed and the dangerous after the rest', () => {
    const reasons: Record<string, { bad: boolean; text: string; short: string }[]> = {
      shut: [{ bad: true, text: '', short: 'trail closed' }], around: [{ bad: false, text: '', short: 'detour' }],
    }
    const tests: DayTests = { snow: () => 0, hazards: (s) => reasons[s.id] ?? [] }
    const weather = forecast({ shut: sun, around: sun, open: rain })
    expect(order([stage('shut'), stage('around'), stage('open')], weather, tests)).toEqual(['open', 'around', 'shut'])
    expect(fitOf(stage('shut'), weather, tests)).toMatchObject({ sky: 'Sunny', why: 'no snow · trail closed' })
  })

  it('puts the great views first, where the weather lets one see them', () => {
    const tests: DayTests = { views: (s) => (s.id.startsWith('ridge') ? 80 : 5) }
    const weather = forecast({ ridge: sun, valley: sun, ridgeWet: rain, valleyWet: rain })
    expect(order([stage('valley'), stage('ridge')], weather, tests)).toEqual(['ridge', 'valley'])
    expect(fitOf(stage('ridge'), weather, tests)).toMatchObject({ sky: 'Sunny', why: 'great views' })
    expect(fitOf(stage('ridgeWet'), weather, tests)).toEqual(fitOf(stage('valleyWet'), weather, tests))
    expect(fitOf(stage('ridge'), weather, { ...tests, fog: () => false })).toMatchObject({ sky: 'Fog or low cloud', why: '' })
  })

  it('reckons with the daylight, the way there and lunch', () => {
    expect(roughEnd({ time_h: 3, station_km: null }, outing)).toBe(12 * 60 + 30)
    expect(roughEnd({ time_h: 3, station_km: 100 }, outing)).toBe(14 * 60)
    expect(roughEnd({ time_h: 3, station_km: 100 }, { ...outing, noTransit: true })).toBe(12 * 60 + 30)
    // sunset on 30 December: 16:44
    expect(fitOf(stage('a', { time_h: 5 }), null)).toMatchObject({ warning: 0 })
    expect(fitOf(stage('a', { time_h: 6.5 }), null)).toMatchObject({ warning: 1, why: 'ends near sunset' })
    expect(fitOf(stage('a', { time_h: 9 }), null)).toMatchObject({ warning: 2, why: 'ends after sunset' })
    expect(fitOf(stage('a', { time_h: 5, station_km: 150 }), null)).toMatchObject({ warning: 2 })
  })

  it('puts the connecting paths last', () => {
    expect(order([stage('path', { from_name: 'Verbindungsweg X' }), stage('wet')], forecast({ path: sun, wet: rain }))).toEqual(['wet', 'path'])
  })

  it('says what could not be checked of a hike, and puts it after those that were', () => {
    const tests: DayTests = { snow: (s) => (s.id === 'off' ? null : 0), unknown: (s) => (s.id === 'lost' ? ['closures', 'avalanches'] : []) }
    const weather = forecast({ off: sun, lost: sun, seen: rain })
    expect(fitOf(stage('off'), weather, tests).why).toBe('snow not checked')
    expect(fitOf(stage('lost'), weather, tests).why).toBe('no snow · closures, avalanche danger not checked')
    expect(fitOf(stage('off', { level: 'winter' }), weather, tests).unchecked).toBe(false)
    expect(order([stage('off'), stage('seen')], weather, tests)).toEqual(['seen', 'off'])
  })

  it('says why, and nothing it does not know', () => {
    expect(fitOf(stage('a'), forecast({ a: sun }), { snow: () => 0 })).toMatchObject({ sky: 'Sunny', why: 'no snow' })
    expect(fitOf(stage('a', { station_km: null }), null)).toMatchObject({ sky: null, why: '' })
  })

  it('puts the weather and the reasons in one line', () => {
    const line = (day: DayWeather | null | undefined, tests: DayTests = {}) => dayLine(day, fitOf(stage('a'), day ? forecast({ a: day }) : null, tests))
    expect(line(sun, { snow: () => 0 })).toMatch(/^\S+ Sunny, 0…8 °C · no snow$/)
    expect(line(sun, { fog: () => false })).toBe('🌫 Fog or low cloud, 0…8 °C')
    expect(line({ ...sun, tmin: null })).toMatch(/^\S+ Sunny$/)
    expect(line(null, { snow: () => 40 })).toBe('No forecast · 40 cm snow')
    expect(line(undefined, { snow: () => 0 })).toBe('No snow')
    expect(dayLine(sun)).toMatch(/0 mm · 0…8 °C$/) // another order
    expect(dayLine(undefined)).toBe('')
  })
})
