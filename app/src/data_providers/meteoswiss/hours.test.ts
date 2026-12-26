import { describe, expect, it } from 'vitest'
import { dayHours, daySummary, freezing } from './hours'
import { fromToday, recent } from './source'
import type { HoursFile } from './types'

// A made-up point at 1,000 m, two days of three hours
const file: HoursFile = {
  run: '1969-07-20T00:00:00Z',
  dates: ['1969-07-20', '1969-07-21'],
  hours: [8, 9, 10],
  fields: ['symbol', 'temp', 'rain', 'zero'],
  points: { '2/100': [[1, 2, 3, 4, 5, null], [10, 11, 12, 13, 14, null], [0, 0, 0.4, 1, 0, null], [2840, 2910, 3000, 3000, 3010, null]] },
}
const at = { point_key: '2/100', point_m: 1000, low_m: 1000, top_m: 2000 }
const before = { date: '1969-07-19', hour: 12 }

describe('hours', () => {
  it('reads the day asked for, the temperatures at the hike\'s heights', () => {
    expect(dayHours(file, at, '1969-07-20', before).map((h) => [h.hour, h.symbol, h.low, h.top, h.rain])).toEqual([[8, 1, 10, 3.5, 0], [9, 2, 11, 4.5, 0], [10, 3, 12, 5.5, 0.4]])
    expect(dayHours(file, at, '1969-07-21', before).map((h) => h.hour)).toEqual([8, 9]) // 10: no forecast
  })

  it('leaves out the hours over, and a field the bundle lacks is null', () => {
    const left = dayHours(file, at, '1969-07-20', { date: '1969-07-20', hour: 9 })
    expect(left.map((h) => h.hour)).toEqual([9, 10])
    expect(left[0].gust).toBeNull()
    expect(dayHours(file, at, '1969-07-20', { date: '1969-07-21', hour: 0 })).toEqual([])
    expect(dayHours(file, at, '1969-07-22', before)).toEqual([])
  })

  it('sums a day up: the mean temperature, the rain in all', () => {
    expect(daySummary(dayHours(file, at, '1969-07-20', before))).toEqual({ low: 11, top: 4.5, rain: 0.4, chance: null, sun: null, gust: null })
    expect(daySummary([]).low).toBeNull()
  })

  it('sums up the hiking hours only', () => {
    const [hour] = dayHours(file, at, '1969-07-20', before)
    const rain = (h: number, mm: number) => ({ ...hour, hour: h, rain: mm })
    expect(daySummary([rain(7, 5), rain(8, 1), rain(17, 2), rain(18, 5)]).rain).toBe(3)
  })

  it('says the freezing level to 100 m', () => {
    const day = dayHours(file, at, '1969-07-20', before)
    expect(freezing(day)).toBe('2,800–3,000 m')
    expect(freezing(day.slice(2))).toBe('3,000 m')
    expect(freezing([])).toBeNull()
  })
})

describe('the bundle\'s forecast', () => {
  it('is used for half a day', () => {
    expect(recent('1969-07-20T00:00:00Z', Date.parse('1969-07-20T11:00:00Z'))).toBe(true)
    expect(recent('1969-07-20T00:00:00Z', Date.parse('1969-07-20T13:00:00Z'))).toBe(false)
  })

  it('loses the days before today', () => {
    const daily = { run: '', dates: ['1969-07-20', '1969-07-21'], points: [{ kind: 1, id: 1, name: 'Arosa', height_m: 1, x: 0, y: 0, days: [null, [1, 0, 8, 19] as [number, number, number, number]] }] }
    expect(fromToday(daily, '1969-07-21')).toMatchObject({ dates: ['1969-07-21'], points: [{ days: [[1, 0, 8, 19]] }] })
    expect(fromToday(daily, '1969-07-20')).toBe(daily)
  })
})
