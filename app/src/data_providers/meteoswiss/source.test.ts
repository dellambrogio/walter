import { describe, expect, it } from 'vitest'
import { digest, swissDate } from './source'

// A made-up point list and four parameter files, as MeteoSwiss publishes them (yesterday is dropped)
const meta = `point_id;point_type_id;station_abbr;postal_code;point_name;point_type_en;point_height_masl;point_coordinates_lv95_east;point_coordinates_lv95_north
1;1;ARO;;Arosa;Station;1878.0;2771031.0;1184830.0
3818;2;;3818;Grindelwald;Postal code;1034.0;2645000.0;1164000.0
9;3;;;Testhorn;Mountain point;3000.0;2650000.0;1160000.0`
const file = (param: string, rows: string[]) => [`point_id;point_type_id;Date;${param}`, ...rows].join('\n')
const files = [
  file('jp2000d0', ['1;1;196907190000;4', '1;1;196907200000;1', '3818;2;196907200000;3', '3818;2;196907210000;5']),
  file('rka150p0', ['1;1;196907200000;0.0', '3818;2;196907200000;2.5', '3818;2;196907210000;-']),
  file('tre200pn', ['1;1;196907200000;8.1', '3818;2;196907200000;10.0']),
  file('tre200px', ['1;1;196907200000;19.4', '3818;2;196907200000;22.0']),
]

describe('MeteoSwiss files', () => {
  it('keeps the days from today, per point, in field order', () => {
    const f = digest('1969-07-20T00:00:00Z', meta, files, '1969-07-20')
    expect(f.dates).toEqual(['1969-07-20', '1969-07-21'])
    expect(f.points.map((p) => p.name)).toEqual(['Arosa', '3818 Grindelwald']) // Testhorn has no values
    expect(f.points[0]).toMatchObject({ kind: 1, id: 1, height_m: 1878, x: 2771031, y: 1184830 })
    expect(f.points[0].days).toEqual([[1, 0, 8.1, 19.4], null])
    expect(f.points[1].days).toEqual([[3, 2.5, 10, 22], [5, null, null, null]])
  })

  it('knows the Swiss date across midnight UTC', () => {
    expect(swissDate(new Date('2026-07-20T22:30:00Z'))).toBe('2026-07-21') // summer time, UTC+2
  })
})
