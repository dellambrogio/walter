import { describe, expect, it } from 'vitest'
import type { TrailRow } from '../../data_providers/openstreetmap/api'
import { DEFAULT_TRAIL_FILTERS, matchesTrail, readTrailParams, sortTrails, stationKm, writeTrailParams, type TrailFilters } from './trailFilters'

const trail = (over: Partial<TrailRow> = {}): TrailRow => ({
  id: 'r1',
  kind: 'ski',
  name: 'Loipe Testtal',
  shape: 'loop',
  km: 12,
  time_h: 1.5,
  ascent: 120,
  descent: 120,
  low_m: 1300,
  top_m: 1420,
  style: 'both',
  difficulty: 'easy',
  lit: false,
  oneway: false,
  bbox: [8, 46.5, 8.1, 46.6],
  point: [8, 46.5],
  ...over,
})
const f = (over: Partial<TrailFilters> = {}): TrailFilters => ({ ...DEFAULT_TRAIL_FILTERS, ...over })

describe('the trails’ filters', () => {
  it('pass everything by default', () => {
    expect(matchesTrail(f(), '', trail({ difficulty: undefined, style: undefined, ascent: undefined }), null)).toBe(true)
  })

  it('find a trail by the start of a word of its name', () => {
    expect(matchesTrail(f(), 'testt', trail(), null)).toBe(true)
    expect(matchesTrail(f(), 'tal', trail(), null)).toBe(false)
  })

  it('keep the kinds picked', () => {
    expect(matchesTrail(f({ kinds: ['sledge'] }), '', trail(), null)).toBe(false)
  })

  it('leave out a trail without the value while a range is in use', () => {
    const network = trail({ shape: 'network', ascent: undefined })
    expect(matchesTrail(f({ ascent: [0, 200] }), '', network, null)).toBe(false)
    expect(matchesTrail(f({ ascent: [0, 200] }), '', trail(), null)).toBe(true)
  })

  it('apply the ascent to ski trails and the descent to sledge runs (a network’s: its drop)', () => {
    const run = trail({ kind: 'sledge', ascent: undefined, descent: undefined, low_m: 1000, top_m: 1500 })
    expect(matchesTrail(f({ ascent: [300, 600] }), '', run, null)).toBe(true)
    expect(matchesTrail(f({ descent: [600, 1000] }), '', run, null)).toBe(false)
    expect(matchesTrail(f({ descent: [400, 1000] }), '', run, null)).toBe(true)
  })

  it('take a trail groomed for both for either style, and need a known difficulty once one is picked', () => {
    expect(matchesTrail(f({ style: ['skating'] }), '', trail({ style: 'both' }), null)).toBe(true)
    expect(matchesTrail(f({ style: ['skating'] }), '', trail({ style: 'classic' }), null)).toBe(false)
    expect(matchesTrail(f({ style: ['classic'] }), '', trail({ kind: 'sledge', style: undefined }), null)).toBe(true)
    expect(matchesTrail(f({ difficulty: ['easy'] }), '', trail({ difficulty: undefined }), null)).toBe(false)
  })

  it('keep only lit ones, and those near enough the start station', () => {
    expect(matchesTrail(f({ lit: true }), '', trail(), null)).toBe(false)
    expect(matchesTrail(f({ station: [0, 30] }), '', trail(), 25)).toBe(true)
    expect(matchesTrail(f({ station: [0, 30] }), '', trail(), 45)).toBe(false)
    expect(matchesTrail(f({ station: [0, 30] }), '', trail(), null)).toBe(false)
  })

  it('sort with missing values last, then by name', () => {
    const rows = [
      { ...trail({ id: 'a', name: 'B', km: 5 }), station_km: null },
      { ...trail({ id: 'b', name: 'A', km: 5 }), station_km: 10 },
      { ...trail({ id: 'c', name: 'C', km: 2 }), station_km: 3 },
    ]
    expect(sortTrails(rows, 'km').map((r) => r.id)).toEqual(['c', 'b', 'a'])
    expect(sortTrails(rows, 'station_km').map((r) => r.id)).toEqual(['c', 'b', 'a'])
    expect(sortTrails(rows, 'name').map((r) => r.id)).toEqual(['b', 'a', 'c'])
  })

  it('measure the distance from the start station', () => {
    expect(stationKm(null, [8, 46.5])).toBeNull()
    expect(stationKm({ lon: 8, lat: 46.5 }, [8, 46.6])).toBeCloseTo(11.1, 1)
  })

  it('go in the link and back, only what differs from the defaults', () => {
    const params = new URLSearchParams()
    const filters = f({ kinds: ['ski'], km: [5, 15], difficulty: ['easy', 'medium'], style: ['skating'], lit: true })
    writeTrailParams(filters, params)
    expect(params.toString()).toBe('tk=ski&tkm=5-15&tdif=easy%2Cmedium&tsty=skating&tlit=1')
    expect(readTrailParams(params)).toEqual(filters)
    expect(readTrailParams(new URLSearchParams('tk=bogus&tkm=9-3'))).toEqual(DEFAULT_TRAIL_FILTERS)
  })

  it('the Wind filter: the day\'s gusts at most the limit, only with a forecast', () => {
    const windy = f({ wind: 50 })
    expect(matchesTrail(windy, '', trail(), null, 45)).toBe(true)
    expect(matchesTrail(windy, '', trail(), null, 50)).toBe(true)
    expect(matchesTrail(windy, '', trail(), null, 55)).toBe(false)
    expect(matchesTrail(windy, '', trail(), null, null)).toBe(false) // no wind known for it
    expect(matchesTrail(windy, '', trail(), null, undefined)).toBe(true) // no forecast for the day: no filter
    expect(matchesTrail(f(), '', trail(), null, 90)).toBe(true)
  })

  it('the Wind filter in the link', () => {
    const params = new URLSearchParams()
    writeTrailParams(f({ wind: 30 }), params)
    expect(params.toString()).toBe('twind=30')
    expect(readTrailParams(params).wind).toBe(30)
    expect(readTrailParams(new URLSearchParams('twind=45')).wind).toBeNull() // not a choice
  })
})
