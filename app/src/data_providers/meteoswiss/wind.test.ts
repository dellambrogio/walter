import { describe, expect, it } from 'vitest'
import { compass, trailWind, windAt, windCell, windHour, windLegend } from './wind'
import type { WindGrid, WindIndex } from './types'

// A made-up 2 × 2 grid over 8-10° E, 46-48° N (dates in 1969)
const box = { west: 8, south: 46, east: 10, north: 48, width: 2, height: 2 }
const grid = (speed: number[], from: number[], gust: number[]): WindGrid => ({
  box, speed: Uint8Array.from(speed), from: Uint8Array.from(from), gust: Uint8Array.from(gust),
})
const index: WindIndex = {
  run: '1969-07-20T00:00:00Z', source: 'made up', step_kmh: 1, grid: box, rows: 'mercator',
  days: [
    { day: '1969-07-20', hours: [8, 10, 12, 14, 16].map((hour) => ({ hour, time: '', file: `${hour}.png`, max_gust_kmh: 40 })) },
    { day: '1969-07-21', hours: [{ hour: 8, time: '', file: 'x.png', max_gust_kmh: 30 }] },
  ],
}

describe('wind', () => {
  it('finds the hour nearest the one asked for, and none past the run', () => {
    expect(windHour(index, '1969-07-20', 11)?.hour).toBe(10)
    expect(windHour(index, '1969-07-20', 17)?.hour).toBe(16)
    expect(windHour(index, '1969-07-21', 12)?.hour).toBe(8)
    expect(windHour(index, '1969-07-22', 12)).toBeNull()
  })

  it('reads a point: rows even in Mercator y, the direction in 256ths', () => {
    // the middle latitude is in the south row: Mercator stretches the north
    expect(windCell(box, 8.5, 47)).toBe(2)
    expect(windCell(box, 8.5, 47.02)).toBe(0)
    expect(windCell(box, 7, 47)).toBe(-1)
    const g = grid([10, 20, 30, 40], [0, 64, 128, 192], [15, 25, 35, 45])
    expect(windAt(g, 9.5, 47.5)).toEqual({ speed: 20, from: 90, gust: 25 })
    expect(windAt(g, 11, 47.5)).toBeNull()
  })

  it("gives a trail's day: per hour the strongest over its points, and the day's highest", () => {
    const calm = grid([5, 5, 5, 5], [0, 0, 0, 0], [10, 10, 10, 10])
    const windy = grid([30, 10, 5, 5], [192, 64, 0, 0], [50, 70, 10, 10])
    const points: [number, number][] = [[8.5, 47.5], [9.5, 47.5], [12, 47]] // the last off the grid
    const day = trailWind(new Map([[10, windy], [8, calm]]), points)!
    expect(day.hours.map((h) => h.hour)).toEqual([8, 10])
    expect(day.hours[1]).toEqual({ hour: 10, speed: 30, from: 90, gust: 70 }) // the gust's place's direction
    expect(day.gust).toBe(70)
    expect(day.speed).toBe(30)
    expect(trailWind(new Map([[8, calm]]), [[12, 47]])).toBeNull()
  })

  it('names the direction and says when there is no forecast', () => {
    expect([0, 44, 90, 225, 350].map(compass)).toEqual(['N', 'NE', 'E', 'SW', 'N'])
    expect(windLegend(index, '1969-07-20', index.days[0].hours[1])).toEqual({ when: 'Sun 20 Jul 10:00', message: null })
    expect(windLegend(index, '1969-07-23', null).message).toBe('no forecast for Wed 23 Jul (until Mon 21 Jul)')
    expect(windLegend(null, '1969-07-23', null).message).toBe('forecast not available')
  })
})
