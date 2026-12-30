import { describe, expect, it } from 'vitest'
import { FOG_OVERCAST, aboveFog, fogAt, fogDays, fogHour, fogHours, fogLegend, fogNear, fogSource } from './fog'
import type { FogGrid, FogHour, FogIndex } from './types'

// 20-21 July 1969: Swiss time was UTC+1 (no summer time until 1981)
const hour = (time: string, plateau_m: number | null = 840, overcast = 0): FogHour => ({ time, file: `${time}.png`, plateau_m, overcast })
const box = { west: 5, south: 45, east: 9, north: 47, width: 40, height: 20 } // 0.1° × 0.1° cells
const index: FogIndex = {
  run: '1969-07-20T03:00:00Z',
  source: 'test',
  step_m: 20,
  grid: box,
  hours: [hour('1969-07-20T06:00:00Z'), hour('1969-07-20T09:00:00Z'), hour('1969-07-20T11:00:00Z'), hour('1969-07-21T05:00:00Z'), hour('1969-07-21T07:00:00Z')],
}

describe('fog hours', () => {
  it('shows 10:00 Swiss time, else the nearest hour of that day', () => {
    expect(fogHour(index, '1969-07-20')?.time).toBe('1969-07-20T09:00:00Z') // 10:00
    expect(fogHour(index, '1969-07-21')?.time).toBe('1969-07-21T07:00:00Z') // 08:00, the nearest
    expect(fogHour(index, '1969-07-22')).toBeNull()
    expect(fogHour(index, '1969-07-20', 12)?.time).toBe('1969-07-20T11:00:00Z') // the hour asked for, 12:00
    expect(fogHour(index, '1969-07-21', 6)?.time).toBe('1969-07-21T05:00:00Z') // 06:00
    expect(fogHour(index, '1969-07-20', 8)?.time).toBe('1969-07-20T06:00:00Z') // 07:00, the nearest the day has
    expect(fogHours(index, '1969-07-20')).toEqual([7, 10, 12])
    expect(fogDays(index)).toEqual(['1969-07-20', '1969-07-21'])
  })
})

describe('fog drawn against the ground', () => {
  // Fog at 800 m west of 7° E (the first 20 columns)
  const west = (rest: number): FogGrid => ({ box, step_m: 20, values: Uint8Array.from({ length: box.width * box.height }, (_, k) => (k % box.width < 20 ? 40 : rest)) })

  it('reaches past the last foggy cell, its top level, and thins out', () => {
    const at = [6.95, 7.05, 7.15, 7.25, 7.45].map((lon) => fogNear(west(0), lon, 46))
    expect(at[0].fog).toBe(1)
    expect(at[1].fog).toBeGreaterThan(0.75) // still drawn in full where the forecast's square ended
    expect(at[1].top_m).toBeCloseTo(800, 0)
    expect(at[2].fog).toBeLessThan(at[1].fog)
    expect(at[3].fog).toBeLessThan(at[2].fog)
    expect(at[4]).toEqual({ fog: 0, overcast: 0, top_m: 0 })
  })

  it('stays out of the overcast', () => {
    expect(fogNear(west(FOG_OVERCAST), 7.05, 46)).toMatchObject({ fog: 0, overcast: 1 })
  })

  it('has nothing outside the grid', () => {
    expect(fogNear(west(0), 4, 44)).toEqual({ fog: 0, overcast: 0, top_m: 0 })
  })
})

describe('fog at a point', () => {
  // Row 10 (centres at 45.95° N), columns 20-23 (7.05-7.35° E): fog 800 m, fog 1000 m, overcast, nothing
  const values = new Uint8Array(box.width * box.height)
  values.set([40, 50, FOG_OVERCAST, 0], 10 * box.width + 20)
  const grid: FogGrid = { box, step_m: 20, values }

  it('reads a cell at its centre', () => {
    const close = (at: { fog: number; overcast: number; top_m: number }, fog: number, overcast: number, top: number) => {
      expect(at.fog).toBeCloseTo(fog)
      expect(at.overcast).toBeCloseTo(overcast)
      expect(at.top_m).toBeCloseTo(top)
    }
    close(fogAt(grid, 7.05, 45.95), 1, 0, 800)
    close(fogAt(grid, 7.25, 45.95), 0, 1, 0)
    close(fogAt(grid, 7.35, 45.95), 0, 0, 0)
  })

  it('blends between cells: the share of fog, and the top of the foggy ones', () => {
    const between = fogAt(grid, 7.1, 45.95) // half way between 800 and 1000
    expect(between.fog).toBeCloseTo(1)
    expect(between.top_m).toBeCloseTo(900)
    const edge = fogAt(grid, 7.05, 45.9) // half way to the empty row below
    expect(edge.fog).toBeCloseTo(0.5)
    expect(edge.top_m).toBeCloseTo(800) // the top doesn't sink towards 0 at the edge
  })

  it('has nothing outside the grid, and fades out towards its edges', () => {
    expect(fogAt(grid, 4, 44)).toEqual({ fog: 0, overcast: 0, top_m: 0 })
    const full: FogGrid = { box, step_m: 20, values: new Uint8Array(box.width * box.height).fill(40) }
    expect(fogAt(full, 7, 46).fog).toBeCloseTo(1)
    expect(fogAt(full, 5.4, 46).fog).toBeCloseTo(0.5) // 4 of the 8 cells of the fade from the west edge
    expect(fogAt(full, 5.4, 46).top_m).toBeCloseTo(800)
  })
})

describe('above the fog', () => {
  const values = new Uint8Array(box.width * box.height)
  values.set([40, 50, FOG_OVERCAST, 0], 10 * box.width + 20) // as above: fog 800 m, 1000 m, overcast, nothing
  const grid: FogGrid = { box, step_m: 20, values }
  const around = (lon: number): [number, number, number, number] => [lon - 0.01, 45.94, lon + 0.01, 45.96]

  it('needs the hike to reach above the fog top where it is', () => {
    expect(aboveFog(grid, around(7.05), 1200)).toBe(true)
    expect(aboveFog(grid, around(7.05), 700)).toBe(false)
    expect(aboveFog(grid, around(7.05), null)).toBe(false) // height unknown
  })

  it('takes a hike without fog, but not an overcast one', () => {
    expect(aboveFog(grid, around(7.35), 500)).toBe(true)
    expect(aboveFog(grid, around(7.25), 3000)).toBe(false)
  })

  it('takes an overcast hike whose summit is above the cloud deck', () => {
    const deckValues = new Uint8Array(box.width * box.height)
    deckValues[10 * box.width + 22] = 100 // the overcast cell's clouds: top 2000 m
    const deck: FogGrid = { box, step_m: 20, values: deckValues }
    expect(aboveFog(grid, around(7.25), 2500, deck)).toBe(true)
    expect(aboveFog(grid, around(7.25), 1800, deck)).toBe(false)
    expect(aboveFog(grid, around(7.25), null, deck)).toBe(false)
  })
})

describe('the legend', () => {
  const at = (plateau: number | null, overcast = 0) => fogLegend(index, '1969-07-20', hour('1969-07-20T09:00:00Z', plateau, overcast))
  it('gives the day and hour, the Plateau fog top and the overcast', () => {
    expect(fogLegend(index, '1969-07-20', index.hours[1])).toEqual({ when: 'Sun 20 Jul 10:00', message: null, top: '~840 m', overcast: null })
    expect(at(1200, 0.3)).toEqual({ when: 'Sun 20 Jul 10:00', message: null, top: "~1'200 m", overcast: 'places' })
    expect(at(null, 0.8)).toEqual({ when: 'Sun 20 Jul 10:00', message: null, top: null, overcast: 'mostly' })
    expect(at(null)).toEqual({ when: 'Sun 20 Jul 10:00', message: 'no sea of fog', top: null, overcast: null })
  })

  it('says when the day is not covered, or there is no forecast', () => {
    expect(fogLegend(index, '1969-07-25', null)).toEqual({ when: null, message: 'no forecast for Fri 25 Jul (until Mon 21 Jul)', top: null, overcast: null })
    expect(fogLegend(null, '1969-07-25', null).message).toBe('forecast not available')
  })
})

describe('two models', () => {
  const both: FogIndex = {
    ...index,
    runs: { 'ICON-CH1': '1969-07-20T03:00:00Z', 'ICON-CH2': '1969-07-20T00:00:00Z' },
    hours: [hour('1969-07-20T09:00:00Z'), { ...hour('1969-07-22T09:00:00Z'), model: 'ICON-CH2' }],
  }
  it('names ICON-CH2 for its hours and in the sources, from its first day', () => {
    expect(fogLegend(both, '1969-07-22', both.hours[1]).when).toBe('Tue 22 Jul 10:00 · ICON-CH2, ~2 km')
    expect(fogLegend(both, '1969-07-20', both.hours[0]).when).toBe('Sun 20 Jul 10:00')
    expect(fogSource(both)).toBe('Fog: MeteoSwiss (ICON-CH1, run Sun 20 Jul, 04:00; from Tue 22 Jul ICON-CH2, run Sun 20 Jul, 01:00)')
    expect(fogSource(index)).toBe('Fog: MeteoSwiss (ICON-CH1, run Sun 20 Jul, 04:00)') // an older bundle
  })
})
