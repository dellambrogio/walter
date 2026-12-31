import { describe, expect, it } from 'vitest'
import { toLv95, toWgs84 } from '../swisstopo/geo'
import { countryWeather, lineWeather, meets, sky, stagePoints, stageWeather } from './weather'
import type { ForecastDay, ForecastFile, StagePoint } from './types'

// Two made-up forecast points, one made-up day (20 July 1969): [symbol, precip_mm, tmin, tmax]
const file: ForecastFile = {
  run: '1969-07-20T00:00:00+00:00',
  dates: ['1969-07-20'],
  points: [
    { kind: 2, id: 100, name: '3818 Grindelwald', height_m: 1000, x: 2645000, y: 1164000, days: [[1, 0, 10, 20]] },
    { kind: 3, id: 200, name: 'Testhorn', height_m: 3000, x: 2650000, y: 1160000, days: [null] },
  ],
}
const stage: StagePoint = { id: '1.11', wx: { kind: 2, point: 100, top_m: 2000, low_m: 800 }, ends: [[2645100, 1164100], [2640000, 1160000]] }

describe('weather', () => {
  it('shifts temperatures to the stage top and low point', () => {
    const w = stageWeather(file, [stage]).stages['1.11']
    expect(w.point).toBe('3818 Grindelwald')
    expect(w.days[0]).toEqual({ symbol: 1, precip_mm: 0, chance: null, sun_min: null, tmin: 3.5, tmax: 21.3 })
  })

  it('falls back to the point nearest the stage start when its point is gone', () => {
    const w = stageWeather(file, [{ ...stage, wx: { ...stage.wx, point: 999 } }]).stages['1.11']
    expect(w.point).toBe('3818 Grindelwald')
  })

  it('gives each place of the country its nearest point, under the place’s own name', () => {
    const bern = { kind: 2, id: 300, name: '3011 Bern', height_m: 540, x: 2600000, y: 1199700, days: [[3, 0, 1, 8]] as ForecastDay[] }
    const points = countryWeather({ ...file, points: [...file.points, bern] }, toLv95).points
    expect(points.length).toBe(7)
    expect(points.find((p) => p.name === 'Bern')).toMatchObject({ height_m: 540, days: [{ symbol: 3, tmax: 8 }] })
  })

  it('uses the point nearest to a drawn line', () => {
    const w = lineWeather(file, [[2649000, 1160500, 2500], [2651000, 1159000, 2900]])
    expect(w?.weather.point).toBe('Testhorn')
    expect([w?.weather.top_m, w?.weather.low_m]).toEqual([2900, 2500])
  })

  it('lists the points the stages use, at their own height', () => {
    const points = stagePoints(file, [stage], toWgs84).points
    expect(points.map((p) => p.name)).toEqual(['3818 Grindelwald'])
    expect(points[0].days[0]?.tmin).toBe(10)
  })
})

describe('the weather filters', () => {
  const passes = (condition: 'dry' | 'sunny', day: ForecastDay, date = '1969-12-20') =>
    meets([condition], stageWeather({ ...file, dates: [date], points: [{ ...file.points[0], days: [day] }] }, [stage]), '1.11', date)

  it('Dry goes by the hiking hours: rain only at night passes', () => {
    expect(passes('dry', [3, 6, 1, 9, 0, 20, 100])).toBe(true)
    expect(passes('dry', [3, 6, 1, 9, 1, 20, 100])).toBe(false)
  })
  it('Dry wants a chance of rain under 50%, and no rain on the day\'s symbol', () => {
    expect(passes('dry', [3, 0, 1, 9, 0.2, 49, 100])).toBe(true)
    expect(passes('dry', [3, 0, 1, 9, 0.2, 50, 100])).toBe(false)
    expect(passes('dry', [14, 0.5, 1, 9, 0.2, 30, 100])).toBe(false)
  })
  it('Sunny wants sunshine for half the daylight: more of it in summer', () => {
    expect(passes('sunny', [3, 0, 1, 9, 0, 0, 260])).toBe(true)
    expect(passes('sunny', [1, 0, 1, 9, 0, 0, 200])).toBe(false)
    expect(passes('sunny', [3, 0, 1, 9, 0, 0, 260], '1969-06-20')).toBe(false)
    expect(passes('sunny', [3, 0, 1, 9, 0, 0, 300], '1969-06-20')).toBe(true)
  })
  it('without the hours, go by the day\'s rain and symbol', () => {
    expect(passes('dry', [14, 0.9, 1, 9])).toBe(true)
    expect(passes('dry', [1, 6, 1, 9])).toBe(false)
    expect(passes('sunny', [2, 0, 1, 9])).toBe(true)
    expect(passes('sunny', [3, 0, 1, 9])).toBe(false)
  })
  it('a day\'s rain is the hiking hours\'', () => {
    const w = stageWeather({ ...file, points: [{ ...file.points[0], days: [[3, 6, 1, 9, 0.3, 20, 100]] }] }, [stage]).stages['1.11']
    expect(w.days[0]).toMatchObject({ precip_mm: 0.3, chance: 20, sun_min: 100 })
  })
})

describe('sky', () => {
  const day = (symbol: number | null, precip_mm = 0) => ({ symbol, precip_mm, chance: null, sun_min: null, tmin: 1, tmax: 5 })
  it('follows the daily pictogram, not the day total (the night counts there)', () => {
    expect(sky(day(1, 6))).toBe('sun')
    expect(sky(day(2))).toBe('sun')
    expect(sky(day(3))).toBe('partly')
    for (const s of [4, 5, 26, 27, 28, 35]) expect(sky(day(s, 3))).toBe('cloud')
    for (const s of [6, 7, 9, 12, 14, 17, 20, 25, 29, 32, 33, 36, 38, 41]) expect(sky(day(s))).toBe('rain')
    for (const s of [8, 11, 16, 19, 22, 30, 34, 37, 39, 42]) expect(sky(day(s))).toBe('snow')
  })
  it('reads a night symbol as the day one, and nothing else', () => {
    expect(sky(day(116))).toBe('snow')
    expect(sky(day(101))).toBe('sun')
    expect(sky(day(null))).toBeNull()
    expect(sky(day(99))).toBeNull()
  })
})
