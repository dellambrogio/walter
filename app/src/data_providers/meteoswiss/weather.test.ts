import { describe, expect, it } from 'vitest'
import { toWgs84 } from '../swisstopo/geo'
import { lineWeather, stagePoints, stageWeather } from './weather'
import type { ForecastFile, StagePoint } from './types'

// Two made-up forecast points, one made-up day (20 July 1969): [sun_h, precip_mm, tmin, tmax, zero_m]
const file: ForecastFile = {
  run: '1969-07-20T00:00:00+00:00',
  dates: ['1969-07-20'],
  fields: ['sun_h', 'precip_mm', 'tmin', 'tmax', 'zero_m'],
  points: [
    { kind: 2, id: 100, name: '3818 Grindelwald', height_m: 1000, x: 2645000, y: 1164000, days: [[8, 0, 10, 20, 3500]] },
    { kind: 3, id: 200, name: 'Testhorn', height_m: 3000, x: 2650000, y: 1160000, days: [null] },
  ],
}
const stage: StagePoint = { id: '1.11', wx: { kind: 2, point: 100, top_m: 2000, low_m: 800 }, ends: [[2645100, 1164100], [2640000, 1160000]] }

describe('weather', () => {
  it('shifts temperatures to the stage top and low point', () => {
    const w = stageWeather(file, [stage]).stages['1.11']
    expect(w.point).toBe('3818 Grindelwald')
    expect(w.days[0]).toEqual({ sun_h: 8, precip_mm: 0, tmin: 3.5, tmax: 21.3, zero_m: 3500 })
  })

  it('falls back to the point nearest the stage start when its point is gone', () => {
    const w = stageWeather(file, [{ ...stage, wx: { ...stage.wx, point: 999 } }]).stages['1.11']
    expect(w.point).toBe('3818 Grindelwald')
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
