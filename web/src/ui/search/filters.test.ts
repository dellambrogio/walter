import { expect, it } from 'vitest'
import { isConnector, DEFAULT_FILTERS, matches, usableFilters, matchesName, readParams, toExpression, withoutWeather, writeParams } from './filters'
import { writeLayers } from '../shared/deeplink'
import type { StageSummary } from '../../data_providers/swissmobility/api'

it('finds My Hikes by the starts of the words in their names, accents ignored', () => {
  expect(matchesName('burg', 'Bergrestaurant Bussalp → Burglauenen')).toBe(true)
  expect(matchesName('BUSS burg', 'Bergrestaurant Bussalp → Burglauenen')).toBe(true)
  expect(matchesName('zurich', 'Around Zürich')).toBe(true)
  expect(matchesName('lauenen', 'Bergrestaurant Bussalp → Burglauenen')).toBe(false) // inside a word
  expect(matchesName('burg eiger', 'Bergrestaurant Bussalp → Burglauenen')).toBe(false) // every word
  expect(matchesName('  ', 'Anything')).toBe(true) // nothing searched
})

it('keeps the stages above the fog while there is a fog test, and puts the filter in the link', () => {
  const stage = { id: '1.03', route_nr: '1', route_name: 'Via Alpina', from_name: 'Weisstannen', to_name: 'Elm', level: 'national', km: 22, time_h: 7.8, ascent: 1400, fitness: 'difficult', technique: 'medium', station_km: null, top_m: 2223 } as unknown as StageSummary
  const on = { ...DEFAULT_FILTERS, fog: true }
  const above = (s: StageSummary) => (s.top_m ?? 0) > 1500
  expect(matches(on, stage, null, undefined, { fog: above })).toBe(true)
  expect(matches(on, { ...stage, top_m: 900 }, null, undefined, { fog: above })).toBe(false)
  expect(matches(on, { ...stage, top_m: 900 }, null)).toBe(true) // no test (the layer off, no forecast): no filter
  expect(JSON.stringify(toExpression(on, [stage, { ...stage, id: '1.04', top_m: 900 }], null, undefined, { fog: above }))).toContain('["literal",["1.03"]]')
  const params = new URLSearchParams()
  writeParams(on, params)
  expect(params.get('fog')).toBe('1')
  expect(readParams(params).fog).toBe(true)
})

it('keeps the stages within the snow depth while there is a snow model, and puts it in the link', () => {
  const stage = { id: '1.03', route_nr: '1', route_name: 'Via Alpina', from_name: 'Weisstannen', to_name: 'Elm', level: 'national', km: 22, time_h: 7.8, ascent: 1400, fitness: 'difficult', technique: 'medium', station_km: null } as unknown as StageSummary
  const deep = { snow: (s: StageSummary) => (s.id === '1.03' ? 60 : 5) }
  const snowy = { ...DEFAULT_FILTERS, snow: [30, 150] as [number, number] } // 30 cm and more
  expect(matches(snowy, stage, null, undefined, deep)).toBe(true)
  expect(matches(snowy, { ...stage, id: '1.04' }, null, undefined, deep)).toBe(false)
  expect(matches(snowy, { ...stage, id: '1.04' }, null)).toBe(true) // no model (the layer off): no filter
  expect(matches({ ...DEFAULT_FILTERS, snow: [0, 10] }, stage, null, undefined, { snow: () => null })).toBe(false) // unknown depth
  expect(JSON.stringify(toExpression(snowy, [stage, { ...stage, id: '1.04' }], null, undefined, deep))).toContain('["literal",["1.03"]]')
  const params = new URLSearchParams()
  writeParams(snowy, params)
  expect(params.get('snow')).toBe('30-150')
  expect(readParams(params).snow).toEqual([30, 150])
})

it('leaves the layer chips that cannot filter now out of the query, and keeps the others', () => {
  const f = { ...DEFAULT_FILTERS, text: 'elm', weather: ['dry' as const], fog: true, snow: [30, 150] as [number, number] }
  expect(usableFilters(f, { weather: true, fog: true, snow: true })).toEqual(f)
  const none = usableFilters(f, { weather: false, fog: false, snow: false })
  expect(none).toEqual({ ...f, weather: [], fog: false, snow: DEFAULT_FILTERS.snow })
  expect(usableFilters(f, { weather: false, fog: true, snow: false })).toEqual({ ...f, weather: [], snow: DEFAULT_FILTERS.snow })
  // so a weather chip without its layer doesn't narrow anything, even with a forecast for the day
  const stage = { id: '1.03', route_nr: '1', route_name: 'Via Alpina', from_name: 'Weisstannen', to_name: 'Elm', level: 'national', km: 22, time_h: 7.8, ascent: 1400, fitness: 'difficult', technique: 'medium', station_km: null } as unknown as StageSummary
  const wet = { run: '', dates: ['2026-12-06'], stages: { '1.03': { days: [{ precip_mm: 12 }] } } } as never
  const dry = { ...DEFAULT_FILTERS, wxDay: '2026-12-06', weather: ['dry' as const] }
  expect(matches(dry, stage, wet)).toBe(false)
  expect(matches(usableFilters(dry, { weather: false, fog: false, snow: false }), stage, wet)).toBe(true)
})

it('keeps a filter in a link next to the layers (one was ov=, which the layers overwrote)', () => {
  const f = { ...DEFAULT_FILTERS, station: [0, 30] as [number, number] }
  const params = new URLSearchParams()
  writeParams(f, params)
  writeLayers({ base: 'light', overlays: ['trails', 'lifts'], terrain: false }, params)
  expect(readParams(params).station).toEqual([0, 30])
  expect(params.get('st')).toBe('0-30')
})

it('knows a connecting path by its ends', () => {
  expect(['Verbindungsweg', 'Verbindungsweg Tal', 'Accès La Vacheries', 'Grindelwald'].map((from_name) => isConnector({ from_name }))).toEqual([true, true, true, false])
})

it('shows only a canton’s hikes, on the list, the map and in the link', () => {
  const stage = (id: string, canton: string | null) => ({ id, canton, route_nr: '1', route_name: 'Way', from_name: 'A', to_name: 'B', level: 'local', fitness: 'easy', technique: 'easy', km: 5, time_h: 2, ascent: 100, station_km: null }) as StageSummary
  const stages = [stage('1', 'VS'), stage('2', 'BE'), stage('3', null)]
  const f = { ...DEFAULT_FILTERS, canton: 'VS' }
  expect(stages.filter((s) => matches(f, s, null)).map((s) => s.id)).toEqual(['1'])
  expect(JSON.stringify(toExpression(f, stages, null))).toContain('["literal",["1"]]')
  const params = new URLSearchParams()
  writeParams(f, params)
  expect(readParams(params).canton).toBe('VS')
  expect(readParams(new URLSearchParams('canton=<b>')).canton).toBe('')
})

it('drops an old link’s weather filters, and only those', () => {
  const link = (hash: string) => withoutWeather(readParams(new URLSearchParams(hash)))
  expect(link('km=5-15&fit=easy&wxd=2027-01-02')).toBeNull() // none: nothing to say
  const kept = link('km=5-15&fog=1&snow=0-20&wx=dry')!
  expect(kept).toEqual({ ...DEFAULT_FILTERS, km: [5, 15] })
})
