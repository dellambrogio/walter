import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Stop, Trip } from './types'
import { dayConnections, finishTime, sbbLink, stopFor, toLeg } from './transport'

const section = (journey: object | null, start = 'Thun', end = 'Interlaken Ost') => ({
  journey,
  departure: { station: { name: start }, departure: '1969-07-20T09:02:00+0100', delay: 3 },
  arrival: { station: { name: end }, arrival: '1969-07-20T09:58:00+0100' },
})

describe('legs', () => {
  it("use the client's modes and lines", () => {
    const bus = toLeg(section({ category: 'B', number: '21' }))
    expect([bus.mode, bus.line, bus.depart, bus.arrive, bus.delay]).toEqual(['BUS', '21', '09:02', '09:58', 3])
    expect(toLeg(section({ category: 'IC', number: '001303' })).line).toBe('IC') // train number: not shown
    expect(toLeg(section({ category: 'R', number: '000061' })).line).toBe('R 61')
    expect(toLeg(section({ category: 'PB', number: '' })).mode).toBe('CABLE_CAR')
    expect(toLeg(section({ category: 'EV', number: '3' })).line).toBe('Rail replacement bus')
    expect(toLeg(section(null)).mode).toBe('WALK')
  })
})

describe('finish time', () => {
  const trip: Trip = { depart: '1969-07-20T08:10:00+01:00', arrive: '1969-07-20T10:20:00+01:00', transfers: 1, legs: [] }
  const start: Stop = { id: '1', name: 'a', distance_m: 300, walk_min: 5, lon: null, lat: null }
  const end: Stop = { id: '2', name: 'b', distance_m: 50, walk_min: 1, lon: null, lat: null }
  it('adds the walks and the hiking time to the first arrival', () => {
    expect(finishTime([trip], 8.0, start, end)).toBe('18:26')
    expect(finishTime([trip], 8.0, start, end, 45)).toBe('19:11')
    expect(finishTime([], 8.0, start, end)).toBe('15:00')
  })
})

describe('day connections', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('asks for stops near both ends, the way there and back, and links sbb.ch', async () => {
    const asked: string[] = []
    vi.stubGlobal('fetch', async (input: string) => {
      const url = new URL(input)
      asked.push(`${url.pathname} ${url.searchParams.get('from') ?? url.searchParams.get('x')}`)
      if (url.pathname.endsWith('/locations')) {
        const near = url.searchParams.get('x') === '46.6'
        return Response.json({
          stations: [
            { id: null, name: 'Some address', distance: 10 },
            { id: near ? '8507492' : '8507390', name: near ? 'Lauterbrunnen' : 'Grindelwald', distance: 200, coordinate: { x: 46.6, y: 7.9 } },
          ],
        })
      }
      const from = url.searchParams.get('from')
      const out = from === 'Bern'
      const bern = { id: '8507000', name: 'Bern' }
      return Response.json({
        from: out ? bern : { id: '8507390', name: 'Grindelwald' },
        to: out ? { id: '8507492', name: 'Lauterbrunnen' } : bern,
        connections: [
          {
            from: { departure: out ? '1969-07-20T08:04:00+0100' : '1969-07-20T17:30:00+0100' },
            to: { arrival: out ? '1969-07-20T09:40:00+0100' : '1969-07-20T19:00:00+0100' },
            transfers: 1,
            sections: [section({ category: 'IR', number: '15' })],
          },
          { from: { departure: '1969-07-21T00:10:00+0100' }, to: { arrival: '1969-07-21T01:00:00+0100' }, transfers: 0, sections: [] },
        ],
      })
    })
    const result = await dayConnections({ name: 'Bern', lon: 7.44, lat: 46.95 }, [7.9, 46.6], [8.03, 46.62], 6, '1969-07-20', null, 30)
    expect(result.start_stop?.name).toBe('Lauterbrunnen')
    expect(result.start_stop?.walk_min).toBe(3)
    expect(result.end_stop?.name).toBe('Grindelwald')
    expect(result.out).toHaveLength(1) // the one after midnight is dropped
    expect(result.out[0].depart).toBe('1969-07-20T08:04:00+01:00')
    expect(result.back_after).toBe('16:16') // 09:40 + 3 + 3 min walks + 6 h + 30 min
    // sbb.ch by stop ids, values as JSON: what the mobile site and the SBB app open
    const link = new URL(result.sbb_out!)
    expect(link.origin + link.pathname).toBe('https://www.sbb.ch/en')
    expect(JSON.parse(link.searchParams.get('stops')!)).toEqual([
      { value: '8507000', type: 'ID', label: 'Bern' },
      { value: '8507492', type: 'ID', label: 'Lauterbrunnen' },
    ])
    expect(link.searchParams.get('date')).toBe('"1969-07-20"')
    expect(link.searchParams.get('time')).toBe('"08:00"')
    expect(link.searchParams.get('moment')).toBe('"DEPARTURE"')
    expect(new URL(result.sbb_back!).searchParams.get('time')).toBe('"16:16"')
    expect(asked).toContain('/v1/connections Bern')
  })

  it('falls back to the old sbb.ch link by name without stop ids', () => {
    const link = sbbLink({ id: null, name: 'Bern' }, { id: '8507492', name: 'Lauterbrunnen' }, '1969-07-20', '08:00')
    expect(link).toContain('fahrplan.xhtml?von=Bern&nach=Lauterbrunnen&datum=20.07.1969&zeit=08%3A00')
  })

  it('reaches a trail end no stop is near by a lift whose station is there', async () => {
    // Mornera: the trail starts at the top station of the cable car from Monte Carasso, 2.5 km from any stop
    const top: [number, number] = [8.9793, 46.2081]
    const valley: [number, number] = [8.9975, 46.1893]
    const lift = { name: 'Monte Carasso-Mornera', website: 'https://mornera.ch/', kind: 'cable_car', length_m: 2515, line: [top, valley] }
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = new URL(String(input))
      const atValley = url.searchParams.get('x') === String(valley[1])
      return Response.json({
        stations: [{ id: '8575157', name: 'Monte Carasso, Urènn/Funivia', distance: atValley ? 290 : 2585, coordinate: { x: 46.18994, y: 9.0008 } }],
      })
    })
    const stop = await stopFor([8.97937, 46.20783], [lift])
    expect(stop?.name).toBe('Monte Carasso, Urènn/Funivia')
    expect(stop?.lift).toEqual({ name: 'Monte Carasso-Mornera', website: 'https://mornera.ch/', kind: 'cable_car', ride_min: 11, line: [valley, top] }) // 2.5 km at 8 m/s, and 5 min wait
    expect(stop?.walk_min).toBe(5 + 11) // 290 m on foot, then the ride
    expect(await stopFor([8.5, 46.5], [lift])).toBeNull() // no lift there either
  })
})
