import { expect, it } from 'vitest'
import type { HourWeather } from '../../data_providers/meteoswiss/api'
import type { Trip } from '../../data_providers/sbb/api'
import { layStrip, NIGHT, SKY_COLOR } from './dayStrip'

const trip = (depart: string, arrive: string) => ({ depart: `2027-01-01T${depart}:00`, arrive: `2027-01-01T${arrive}:00` }) as Trip
const hours = Array.from({ length: 14 }, (_, i) => ({ hour: 6 + i, symbol: i === 7 ? 9 : 1, rain: i === 7 ? 2 : 0, low: 4, top: 0 }) as HourWeather)
const hike = { start: 9 * 60 + 49, end: 16 * 60 + 9, lunch: { start: 760, minutes: 45 } }
const place = { lat: 47.2, lon: 7.5 }

it('goes from the first train’s hour to the last one’s', () => {
  const s = layStrip({ day: '2027-01-01', rides: [trip('08:04', '09:38'), trip('16:34', '17:30')], hike, hours, place })
  expect(s.written).toEqual([8, 10, 12, 14, 16, 18])
  expect([s.x(8 * 60), s.x(13 * 60), s.x(18 * 60)]).toEqual([0, 0.5, 1])
  // two hours each: rain at 13:00 is told, though 12:00 is dry; the first two hours are the hike's from 9:00 on
  expect(s.weather.map((w) => [w.start / 60, w.symbol, w.temp, w.away])).toEqual([[8, 1, 2, false], [10, 1, 2, false], [12, 9, 2, false], [14, 1, 2, false], [16, 1, 2, false]])
})

it('is the hike alone without trains or a forecast', () => {
  const s = layStrip({ day: '2027-01-01', rides: [null, null], hike, hours: [], place })
  expect([s.trips, s.weather, s.written[0]]).toEqual([[], [], 9])
})

it('colours the bar as the weather over it: yellow only for sun', () => {
  const at = (symbol: number | null, minutes: number) => {
    const s = layStrip({ day: '2027-01-01', rides: [trip('06:04', '09:38'), trip('16:34', '18:30')], hike, place,
      hours: symbol === null ? [] : hours.map((h) => ({ ...h, symbol, rain: 0 })) })
    return s.bar.reduce((a, b) => (Math.abs(b.at - s.x(minutes)) < Math.abs(a.at - s.x(minutes)) ? b : a)).color
  }
  expect([1, 3, 5, 9, 8, null].map((symbol) => at(symbol, 720))).toEqual((['sun', 'partly', 'cloud', 'rain', 'snow', 'none'] as const).map((k) => SKY_COLOR[k]))
  expect([at(1, 6 * 60), at(5, 6 * 60), at(5, 19 * 60)]).toEqual([NIGHT, NIGHT, NIGHT])
})
