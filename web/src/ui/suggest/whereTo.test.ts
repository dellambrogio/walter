import { describe, expect, it } from 'vitest'
import type { Outing } from './outing'
import { inSeason, whereTo } from './whereTo'

const hike = (id: string, lon: number, more: Partial<Outing> = {}) =>
  ({ id, route_name: id, from_name: 'A', to_name: 'B', level: 'national', time_h: 3, top_m: 900, station_km: 20, bbox: [lon, 46.8, lon + 0.02, 46.82], ...more }) as Outing
const ids = (hikes: Outing[], more: Partial<Parameters<typeof whereTo>[1]> = {}) =>
  whereTo(hikes, { planned: null, favourites: new Set(), views: { fine: 80, plain: 20, far: 99, alpine: 90 }, month: 1, count: 3, ...more }).map((s) => s.id)
const hikes = [hike('plain', 7), hike('far', 10, { station_km: 140 }), hike('fine', 8), hike('alpine', 9, { top_m: 2600 }), hike('stroll', 6.5, { time_h: 0.5 })]

describe('where to', () => {
  it('has the favourites first, then those near the station with the best views, the far ones after', () => {
    expect(ids(hikes)).toEqual(['fine', 'plain', 'far'])
    expect(ids(hikes, { favourites: new Set(['far']) })).toEqual(['far', 'fine', 'plain'])
  })
  it('keeps those under snow for the summer, unless there is nothing else', () => {
    expect(ids(hikes, { month: 8 })).toEqual(['alpine', 'fine', 'plain'])
    expect(ids(hikes, { favourites: new Set(['alpine']) })).not.toContain('alpine')
    expect(ids([hikes[3], hikes[0]])).toEqual(['plain', 'alpine'])
  })
  it('leaves out what is planned already, a favourite too', () =>
    expect(ids(hikes, { planned: 'fine', favourites: new Set(['fine']) })).toEqual(['plain', 'far', 'alpine']))
  it('goes by the views alone without a station', () =>
    expect(ids(hikes.map((s) => ({ ...s, station_km: null })))).toEqual(['far', 'fine', 'plain']))
  it('has no season for what is for the snow', () => {
    expect(inSeason({ level: 'snowshoe', top_m: 2400 }, 1)).toBe(true)
    expect(inSeason({ level: 'national', top_m: 1800 }, 5)).toBe(true)
    expect(inSeason({ level: 'national', top_m: 1800 }, 11)).toBe(false)
  })
})
