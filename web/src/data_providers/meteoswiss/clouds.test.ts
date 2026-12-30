import { describe, expect, it } from 'vitest'
import { cloudBase, cloudsAt, cloudsCell, cloudsHour, cloudsLegend, cloudsSky, cloudsWords } from './clouds'
import type { CloudsGrid, CloudsIndex } from './types'

const box = { west: 6, south: 46, east: 10, north: 48, width: 2, height: 1 }
const hour = (h: number) => ({ hour: h, time: '1969-07-20T08:00:00Z', file: `${h}.png`, max_rain_mm: 1.2, max_snow_mm: 0, storm: false })
const index: CloudsIndex = {
  run: '1969-07-20T06:00:00Z',
  source: 'test',
  step_mm: 0.1,
  storm: 128,
  ground: 'ground.png',
  ground_step_m: 20,
  grid: box,
  rows: 'mercator',
  days: [{ day: '1969-07-20', hours: [hour(8), hour(10), hour(12)] }],
}
const grid: CloudsGrid = {
  box,
  step_mm: 0.1,
  storm: 128,
  rain: Uint8Array.from([12, 0]),
  snow: Uint8Array.from([0, 25]),
  cloud: Uint8Array.from([80 + 128, 5]),
  low: Uint8Array.from([40, 0]),
  mid: Uint8Array.from([0, 60]),
  high: Uint8Array.from([10, 0]),
  base: Float32Array.from([800, NaN]),
  ground: Float32Array.from([500, 2000]),
}

describe('clouds', () => {
  it('picks the nearest hour of the day, none for a day the run misses', () => {
    expect(cloudsHour(index, '1969-07-20', 11)?.hour).toBe(10)
    expect(cloudsHour(index, '1969-07-20', 17)?.hour).toBe(12)
    expect(cloudsHour(index, '1969-07-21', 10)).toBeNull()
  })

  it('reads a cell: rain and snow in mm/h, the cloud cover without the storm flag', () => {
    expect(cloudsCell(grid, 0)).toEqual({ rain: 1.2000000000000002, snow: 0, cloud: 80, storm: true })
    expect(cloudsCell(grid, 1)).toMatchObject({ rain: 0, snow: 2.5, cloud: 5, storm: false })
    expect(cloudsAt(grid, 7, 47)?.storm).toBe(true)
    expect(cloudsAt(grid, 9, 47)?.snow).toBe(2.5)
    expect(cloudsAt(grid, 11, 47)).toBeNull()
  })

  it('says it in words', () => {
    expect(cloudsWords(cloudsCell(grid, 0))).toEqual(['Thunderstorm likely', 'Rain 1.2 mm/h', 'Cloud cover 80 %'])
    expect(cloudsWords({ rain: 0.2, snow: 0, cloud: 0, storm: false })).toEqual(['Light rain 0.2 mm/h', 'Clear sky'])
  })

  it('says when the day has no forecast', () => {
    expect(cloudsLegend(index, '1969-07-20', index.days[0].hours[1]).when).toBe('Sun 20 Jul 10:00')
    expect(cloudsLegend(index, '1969-07-22', null).message).toBe('no forecast for Tue 22 Jul (until Sun 20 Jul)')
    expect(cloudsLegend(null, '1969-07-20', null).message).toBe('forecast not available')
  })
})

describe('cloudsSky', () => {
  const at = (rain: number, snow: number, cloud: number) => ({ rain, snow, cloud, storm: false })
  it('is rain or snow, whichever falls more, from 0.1 mm/h on average', () => {
    expect(cloudsSky([at(0.1, 0, 100)])).toBe('rain')
    expect(cloudsSky([at(0.1, 0.3, 100)])).toBe('snow')
    // the day's mean: one wet hour of five isn't a rainy day
    expect(cloudsSky([at(0.4, 0, 100), at(0, 0, 100), at(0, 0, 100), at(0, 0, 100), at(0, 0, 100)])).toBe('cloud')
    expect(cloudsSky([at(0.3, 0, 90), at(0.2, 0, 90), at(0, 0, 90)])).toBe('rain')
  })
  it('is else from the mean cloud cover', () => {
    expect(cloudsSky([at(0, 0, 10), at(0, 0, 20)])).toBe('sun')
    expect(cloudsSky([at(0.05, 0, 40)])).toBe('partly')
    expect(cloudsSky([at(0, 0, 60)])).toBe('cloud')
  })
  it('is null without values', () => expect(cloudsSky([])).toBeNull())
})

describe('cloudBase', () => {
  it('reads the steps as metres above the ground, the "none" byte as NaN', () => {
    expect([...cloudBase(Uint8Array.from([0, 16, 255]), 3, 50, 255)]).toEqual([0, 800, NaN])
  })
  it('is all NaN without a file (a bundle from before the bases)', () => {
    expect([...cloudBase(null, 2, 50, 255)]).toEqual([NaN, NaN])
  })
})
