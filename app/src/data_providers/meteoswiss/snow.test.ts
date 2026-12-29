import { describe, expect, it } from 'vitest'
import { SNOW_MAX_AGE_MS, hikeSnow, lineSnow, snowAt, snowOnWay, snowDay, snowStations, snowWhen, type SourceFile } from './snow'
import { SNOW_CLASSES, snowColor, snowPixels } from '../../layers/snow'

const NOW = Date.parse('2026-12-05T10:35:00Z')
const station = (id: string, value: number | null, reference_ts: string, east = 2771330, altitude = '1845.00') => ({
  id,
  geometry: { coordinates: [east, 1184799] as [number, number] },
  properties: { station_name: `Station ${id}`, value, reference_ts, altitude },
})

describe('snowStations', () => {
  it('keeps the stations with a recent measurement, in WGS84', () => {
    const manual: SourceFile = {
      features: [
        station('ARO', 19, '2026-12-05T06:00:00Z'),
        station('NOD', 99999, '-'), // sent nothing
        station('OLD', 40, new Date(NOW - SNOW_MAX_AGE_MS - 1).toISOString()), // stopped
        station('NUL', null, '2026-12-05T06:00:00Z'),
      ],
    }
    const result = snowStations({ manual, auto: null }, NOW).features
    expect(result.map((f) => f.properties)).toEqual([
      { id: 'ARO', name: 'Station ARO', height_m: 1845, depth_cm: 19, time: '2026-12-05T06:00:00.000Z', kind: 'manual' },
    ])
    const [lon, lat] = result[0].geometry.coordinates
    expect(lon).toBeCloseTo(9.68, 1)
    expect(lat).toBeCloseTo(46.78, 1)
  })

  it('keeps a station in both files once, its newer measurement', () => {
    const manual: SourceFile = { features: [station('ELM', 13, '2026-12-05T06:00:00Z'), station('BER', 99999, '-')] }
    const auto: SourceFile = { features: [station('ELM', 14, '2026-12-05T09:30:00Z'), station('BER', 0, '2026-12-05T09:30:00Z')] }
    const result = snowStations({ manual, auto }, NOW).features.map((f) => f.properties)
    expect(result.map((p) => [p.id, p.depth_cm, p.kind])).toEqual([
      ['ELM', 14, 'auto'],
      ['BER', 0, 'auto'],
    ])
  })

  it('works with one file missing', () => {
    expect(snowStations({ manual: null, auto: null }, NOW).features).toEqual([])
  })
})

describe('snowWhen', () => {
  it('says the day and the time in Swiss time, and how', () => {
    expect(snowWhen({ time: '2026-12-05T06:00:00Z', kind: 'manual' }, NOW)).toBe('today 07:00, by an observer')
    expect(snowWhen({ time: '2026-12-04T09:30:00Z', kind: 'auto' }, NOW)).toBe('yesterday 10:30, automatic')
    expect(snowWhen({ time: '2026-12-03T06:00:00Z', kind: 'manual' }, NOW)).toBe('Thu 3 Dec 07:00, by an observer')
  })
})

describe('snowColor', () => {
  it('grey without snow, deeper blues for more', () => {
    expect(snowColor(0)).toBe('#b9bec6')
    expect(snowColor(5)).toBe('#cfe9f7')
    expect(snowColor(45)).toBe('#4a9de0')
    expect(snowColor(250)).toBe('#3b1a5c')
  })
})

describe('the model snow', () => {
  const index = {
    run: '2026-12-05T06:00:00Z',
    source: 'test',
    step_cm: 2,
    grid: { west: 5.8, south: 45.7, east: 10.7, north: 47.905, width: 2, height: 2 },
    rows: 'mercator' as const,
    days: [{ day: '2026-12-05', time: '2026-12-05T09:00:00Z', file: 'a.png' }],
  }

  it('finds the day, or none past the run', () => {
    expect(snowDay(index, '2026-12-05')?.file).toBe('a.png')
    expect(snowDay(index, '2026-12-08')).toBeNull()
  })

  it('colours the cells as the dots, see-through, nothing under 1 cm', () => {
    const px = snowPixels({ box: index.grid, step_cm: 2, values: new Uint8Array([0, 3, 25, 200]) })
    expect([...px.slice(0, 4)]).toEqual([0, 0, 0, 0])
    expect([...px.slice(4, 7)]).toEqual([0xcf, 0xe9, 0xf7]) // 6 cm
    expect([...px.slice(8, 11)]).toEqual([0x4a, 0x9d, 0xe0]) // 50 cm
    expect([...px.slice(12, 15)]).toEqual([0x3b, 0x1a, 0x5c]) // 4 m
    expect(px[7]).toBeGreaterThan(100)
  })
})

describe('the model at a point', () => {
  // 4 × 2 cells over 6-10° E, 46-47° N; rows equally spaced in Mercator y (the middle row edge is just south of 46.5°)
  const box = { west: 6, south: 46, east: 10, north: 47, width: 4, height: 2 }
  const grid = { box, step_cm: 2, values: Uint8Array.from([0, 10, 20, 30, 40, 50, 60, 70]) }

  it('reads the cell a point is in, in cm, and nothing outside', () => {
    expect(snowAt(grid, 6.5, 46.9)).toBe(0)
    expect(snowAt(grid, 9.5, 46.9)).toBe(60)
    expect(snowAt(grid, 7.5, 46.1)).toBe(100)
    expect(snowAt(grid, 5, 46.5)).toBeNull()
  })

  it('takes the most at the ends and the middle of a hike', () => {
    expect(hikeSnow(grid, [[6.5, 46.9], [7.5, 46.9]], [6.5, 46.1, 9.5, 46.9])).toBe(120) // the middle (8, 46.5): the south row, third column
    expect(hikeSnow(grid, [[6.5, 46.9]], [6.4, 46.8, 6.6, 46.95])).toBe(0)
    expect(hikeSnow(grid, [[2, 40]], [1, 39, 3, 41])).toBeNull()
  })

  it('takes the most along a line, between its points too', () => {
    expect(lineSnow(grid, [[6.5, 46.9], [9.5, 46.9], [6.5, 46.9]])).toBe(60) // a pass halfway
    expect(lineSnow(grid, [[8.5, 46.9], [8.5, 46.1], [6.5, 46.9]])).toBe(120)
    expect(lineSnow(grid, [[6.5, 46.1], [9.5, 46.1]])).toBe(140)
    expect(lineSnow(grid, [[6.5, 46.9]])).toBe(0)
    expect(lineSnow(grid, [[2, 40], [3, 41]])).toBeNull()
  })
})

describe('the snow classes', () => {
  // Lightness alone must give the order (cartography skill, colours.md): from 1 cm up, each class darker than the last
  const luminance = (hex: string) => {
    const lin = (i: number) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * lin(1) + 0.7152 * lin(3) + 0.0722 * lin(5)
  }
  it('get darker with every class, the deeper the darker', () => {
    const lums = SNOW_CLASSES.slice(1).map(([, c]) => luminance(c))
    lums.slice(1).forEach((l, i) => expect(l).toBeLessThan(lums[i]))
  })
})

describe('the snow at the height of the trail', () => {
  // three cells from west to east: the valley (500 m, none), the slope (1400 m, 80 cm), the ridge (2000 m, 150 cm)
  const grid = {
    box: { west: 0, south: 46, east: 3, north: 47, width: 3, height: 1 }, step_cm: 2,
    values: Uint8Array.from([0, 40, 75]), ground: { step_m: 20, values: Uint8Array.from([25, 70, 100]) },
  }

  it("takes the cell around it nearest in height when its own is far off", () => {
    expect(snowAt(grid, 1.5, 46.5)).toBe(80)
    expect(snowAt(grid, 1.5, 46.5, 600)).toBe(0) // the foot of the slope
    expect(snowAt(grid, 1.5, 46.5, 1300)).toBe(80)
    expect(snowAt(grid, 1.5, 46.5, 1950)).toBe(150) // on top of it: more, too
    expect(snowAt({ ...grid, ground: undefined }, 1.5, 46.5, 600)).toBe(80) // a bundle without heights
  })

  it('says how much of the way is deep', () => {
    const line: [number, number][] = [[0.5, 46.5], [1.5, 46.5], [2.5, 46.5]]
    expect(snowOnWay(grid, line, [500, 500, 500], 30)).toMatchObject({ cm: 80 }) // around the ridge's cell the slope is the lowest
    const all = snowOnWay(grid, line, null, 30)!
    expect(all.cm).toBe(150)
    expect(all.deepKm / all.km).toBeCloseTo(0.75, 1)
    expect(snowOnWay(grid, [[9, 46.5]], null, 30)).toBeNull()
  })
})
