import { expect, test } from 'vitest'
import type { Outing } from '../suggest/outing'
import { firstOutings } from './firstOuting'

const hike = (id: string, lon: number, more: Partial<Outing> = {}) =>
  ({ id, level: 'local', time_h: 3, technique: 'easy', top_m: 1000, ends: [[lon, 47]], bbox: [lon, 47, lon, 47], ...more }) as Outing
const bern = { lon: 7.44, lat: 47 }
const [june, december] = [new Date(2026, 5, 15), new Date(2026, 11, 15)]
const ids = (o: Partial<Parameters<typeof firstOutings>[0]>) =>
  firstOutings({ outings: [], origin: bern, views: null, date: june, random: 0, ...o }).map((f) => f.outing.id)

test('near the station: the best views first, farther only when nothing is near', () => {
  const outings = [hike('near', 7.5), hike('views', 7.6), hike('far', 7.95)]
  expect(ids({ outings, views: { near: 20, views: 60, far: 90 } })).toEqual(['views', 'near'])
  expect(ids({ outings: [outings[2]] })).toEqual(['far'])
})

test('nothing too long, too short, difficult, or up in the snow in winter', () => {
  const outings = [hike('long', 7.5, { time_h: 7 }), hike('short', 7.5, { time_h: 0.5 }), hike('hard', 7.5, { technique: 'difficult' }), hike('high', 7.5, { top_m: 2200 })]
  expect(ids({ outings })).toEqual(['high'])
  expect(ids({ outings, date: december })).toEqual([])
  expect(ids({ outings: [hike('winter', 7.5, { level: 'winter', top_m: 2200 })], date: december })).toEqual(['winter'])
})

test('without a station: a famous one, by season and by chance', () => {
  const outings = [hike('353.00', 8), hike('351.00', 7.9), hike('113.00', 6.7), hike('other', 7.5)]
  expect(ids({ outings, origin: null })[0]).toBe('353.00')
  expect(ids({ outings, origin: null, random: 0.99 })[0]).toBe('113.00')
  expect(ids({ outings, origin: null, date: december })).toEqual(['113.00'])
  expect(firstOutings({ outings, origin: null, views: null, date: june, random: 0 })[0].km).toBe(null)
})

test('a ride is a day’s stage, a ski trail one with a name or a single way', () => {
  const rides = [{ ...hike('cycling.1', 7.5, { sport: 'cycling' }), whole: 3 }, hike('cycling.1.2', 7.6, { sport: 'cycling' })]
  expect(ids({ outings: rides })).toEqual(['cycling.1.2'])
  expect(ids({ outings: rides, origin: null })[0]).toBe('cycling.1.2')
  expect(ids({ outings: [hike('net', 7.5, { sport: 'ski', ascent: 0, route_name: 'Ski trails near Bern' }), hike('loop', 7.6, { sport: 'ski', ascent: 80, time_h: 1, route_name: 'Ski trails near Thun' })] })).toEqual(['loop'])
})
