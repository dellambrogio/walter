import { afterEach, describe, expect, it, vi } from 'vitest'
import type { LonLat, TrailRoute } from '../swisstopo/types'
import type { Connections, Stop, Trip } from './types'
import { walkBy, type Walk } from './walk'
import { dayConnections, drawnStop, findStations, finishTime, laterTrips, sbbAppLink, sbbLink, stationsNear, stopAt, stopsAt, swissTime, ticketLink, TimetableError, toLeg, toTrip } from './transport'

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
    const lift = toLeg(section({ category: null, number: '2577', operator: 'StSS', trip: { id: '.ojp-93-257-7.1.TA.1.j27' } }))
    expect([lift.mode, lift.line, lift.operator]).toEqual(['LIFT', null, 'StSS'])
    expect(toLeg(section(null)).mode).toBe('WALK')
  })
})

describe('station search', () => {
  afterEach(() => vi.unstubAllGlobals())

  it("tells a timetable that can't be reached from a search that finds nothing, and asks again after a failure", async () => {
    vi.stubGlobal('fetch', async () => Promise.reject(new TypeError('Failed to fetch')))
    await expect(findStations('Nowhere')).rejects.toBeInstanceOf(TimetableError)
    vi.stubGlobal('fetch', async () => new Response('', { status: 504 }))
    await expect(findStations('Nowhere')).rejects.toBeInstanceOf(TimetableError)
    vi.stubGlobal('fetch', async () => Response.json({ stations: [] }))
    await expect(findStations('Nowhere')).resolves.toEqual([])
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

describe("a drawn hike's stop", () => {
  const stop: Stop = { id: '1', name: 'a', distance_m: 60, walk_min: 1, lon: 7.9, lat: 46.6 }
  it('has no walk to add once the hike is at it', () => {
    expect(drawnStop(stop)?.walk_min).toBe(0)
    expect(drawnStop({ ...stop, distance_m: 300, walk_min: 5 })?.walk_min).toBe(5)
    expect(drawnStop(null)).toBeNull()
  })
  it('keeps the ride of a lift', () => {
    const lift = { name: 'L', website: null, kind: 'gondola', ride_min: 11, line: [] }
    expect(drawnStop({ ...stop, walk_min: 12, lift })?.walk_min).toBe(12)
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
    // sbb.ch by name and stop id, in the form its own address bar has (the JSON form opens an empty search)
    const link = new URL(result.sbb_out!)
    expect(link.origin + link.pathname).toBe('https://www.sbb.ch/en')
    expect(link.searchParams.get('stops')).toBe('Bern_I8507000~Lauterbrunnen_I8507492')
    expect(link.searchParams.get('day')).toBe('1969-07-20')
    expect(link.searchParams.get('time')).toBe('08_00')
    expect(link.searchParams.get('moment')).toBe('dep')
    expect(new URL(result.sbb_back!).searchParams.get('time')).toBe('16_16')
    expect(new URL(result.sbb_app_out!).searchParams.get('to')).toBe('Lauterbrunnen')
    expect(asked).toContain('/v1/connections Bern')
  })

  it('asks for no way there, or back, where the start station is', async () => {
    const asked: string[] = []
    vi.stubGlobal('fetch', async (input: string) => {
      const url = new URL(input)
      if (url.pathname.endsWith('/locations')) {
        const near = url.searchParams.get('x') === '46.73'
        return Response.json({ stations: [near ? { id: '8507100', name: 'Thun', distance: 0, coordinate: { x: 46.73, y: 7.9 } } : { id: '8571393', name: 'Bern, Bahnhof', distance: 0, coordinate: { x: 46.951, y: 7.44 } }] })
      }
      asked.push(`${url.searchParams.get('from')}`)
      return Response.json({ from: { id: '3', name: 'x' }, to: { id: '4', name: 'y' }, connections: [] })
    })
    const bern = { name: 'Bern', lon: 7.44, lat: 46.95 }
    const [thun, home] = [[7.9, 46.73], [7.44, 46.951]] as [[number, number], [number, number]]
    const ends = await dayConnections(bern, thun, home, 2, '1969-07-20', null, 30)
    expect(ends).toMatchObject({ ends_home: true, back: [], sbb_back: null, sbb_app_back: null })
    expect([ends.starts_home, asked.length]).toEqual([undefined, 1])
    const starts = await dayConnections({ ...bern, departure: '09:00' }, home, thun, 2, '1969-07-20', null, 30)
    expect(starts).toMatchObject({ starts_home: '09:00', out: [], sbb_out: null, back_after: '11:30' })
    expect([starts.ends_home, asked.length]).toEqual([undefined, 2])
  })

  it('links the same search in the SBB Mobile app, by name, the time in Unix seconds', () => {
    const link = new URL(sbbAppLink({ id: '8503000', name: 'Zürich HB' }, { id: null, name: 'Grindelwald Terminal' }, '2026-12-08', '07:35'))
    expect(link.origin + link.pathname).toBe('https://app.sbbmobile.ch/timetable')
    expect(link.searchParams.get('from')).toBe('Zürich HB')
    expect(link.searchParams.get('to')).toBe('Grindelwald Terminal')
    expect(link.searchParams.get('time')).toBe('1796711700') // 07:35 in Switzerland, winter time (UTC+1)
    expect(link.searchParams.get('timemode')).toBe('departure')
  })

  it('reads a time as Swiss time, in summer and winter, wherever the browser is', () => {
    expect(swissTime('2026-12-08', '07:35')).toBe(Date.UTC(2026, 11, 8, 6, 35))
    expect(swissTime('2026-07-20', '08:00')).toBe(Date.UTC(2026, 6, 20, 6, 0))
  })

  it('links a stop without an id by its name alone', () => {
    const link = new URL(sbbLink({ id: null, name: 'Zürich HB' }, { id: '8507492', name: 'Lauterbrunnen' }, '1969-07-20', '07:35'))
    expect(link.searchParams.get('stops')).toBe('Zürich HB~Lauterbrunnen_I8507492')
    expect(link.searchParams.get('time')).toBe('07_35')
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
    const stop = await stopAt('start', [8.97937, 46.20783], { lifts: [lift] })
    expect(stop?.name).toBe('Monte Carasso, Urènn/Funivia')
    expect(stop?.lift).toEqual({ name: 'Monte Carasso-Mornera', website: 'https://mornera.ch/', kind: 'cable_car', ride_min: 11, line: [valley, top] }) // 2.5 km at 8 m/s, and 5 min wait
    expect(stop?.walk_min).toBe(5 + 11) // 290 m on foot, then the ride
    expect(await stopAt('start', [8.5, 46.5], { lifts: [lift] })).toMatchObject({ far: true, distance_m: 2585 }) // no lift there: the nearest, far
  })
})

describe('the walk between a stop and the trail', () => {
  afterEach(() => vi.unstubAllGlobals())
  const trail: LonLat = [7.9, 46.7] // points of its own: answers are cached by URL
  const at: LonLat = [7.905, 46.7]
  const near = (distance: number) =>
    vi.stubGlobal('fetch', async () => Response.json({ stations: [{ id: '1', name: 'Dorf', distance, coordinate: { x: at[1], y: at[0] } }] }))
  const up: Walk = async (from) => (from === trail ? 20 : 35) // the trail is above the stop

  it('is the one along the paths, the way it is walked', async () => {
    near(400)
    expect(await stopAt('start', trail, { walk: up })).toMatchObject({ walk_min: 35 })
    expect(await stopAt('end', trail, { walk: up })).toMatchObject({ walk_min: 20 })
  })

  it("is the straight line's without a path, marked as an estimate unless the hike is at the stop", async () => {
    near(400)
    expect(await stopAt('start', trail, { walk: async () => null })).toMatchObject({ walk_min: 6, walk_estimated: true })
    near(40)
    expect((await stopAt('start', [7.9, 46.71], { walk: async () => null }))?.walk_estimated).toBeUndefined()
  })

  it("goes to the lift's station, the ride added", async () => {
    const top: LonLat = [8.9793, 46.3081]
    const valley: LonLat = [8.9975, 46.2893]
    const lift = { name: 'L', website: null, kind: 'cable_car', length_m: 2515, line: [top, valley] }
    vi.stubGlobal('fetch', async (input: string) =>
      Response.json({ stations: [{ id: '1', name: 'V', distance: new URL(input).searchParams.get('x') === '46.2893' ? 290 : 2585, coordinate: { x: 46.29, y: 9.0 } }] }))
    const asked: LonLat[][] = []
    const stop = await stopAt('start', top, { lifts: [lift], walk: async (a, b) => (asked.push([a, b]), 7) })
    expect(asked).toContainEqual([[9.0, 46.29], valley])
    expect(stop?.walk_min).toBe(7 + 11)
  })

  const routed = (waypoints: LonLat[]) => async () => ({ waypoints, time_h: 0.5 }) as TrailRoute
  it("doesn't wait for paths that never come", async () => {
    vi.useFakeTimers()
    const walk = walkBy(() => new Promise(() => {}))(at, trail)
    await vi.advanceTimersByTimeAsync(8000)
    expect(await walk).toBeNull()
    vi.useRealTimers()
  })

  it('adds the way to the nearest path, and is none when that is far off or no path leads there', async () => {
    expect(await walkBy(routed([at, trail]))(at, trail)).toBe(30)
    expect(await walkBy(routed([[7.906, 46.7], trail]))(at, trail)).toBe(32) // 77 m more
    expect(await walkBy(routed([[7.91, 46.7], trail]))(at, trail)).toBeNull()
    expect(await walkBy(async () => Promise.reject(new Error('No path')))(at, trail)).toBeNull()
    await expect(walkBy(async () => Promise.reject(new DOMException('', 'AbortError')))(at, trail)).rejects.toThrow()
  })
})

describe('the stops to choose from', () => {
  afterEach(() => vi.unstubAllGlobals())
  // Seven stops 200 m apart; the walk to the nearer ones is longer (they're over the gorge)
  const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g']
  const around = (first = 200) =>
    vi.stubGlobal('fetch', async () => Response.json({ stations: ids.map((id, i) => ({ id, name: id, distance: first + i * 200, coordinate: { x: 46.8, y: 7 + i / 1000 } })) }))
  const walk: Walk = async (a, b) => 60 - Math.round((Math.min(a[0], b[0]) - 7) * 1000) * 5
  const names = (s: Stop | null) => s?.choices?.map((c) => c.id).join('')

  it('are the five quickest to walk to, the first of them picked at first', async () => {
    around()
    const stop = await stopAt('start', [7.5, 46.8], { walk })
    expect([stop?.id, names(stop)]).toEqual(['g', 'gfedc'])
  })

  it('keep the one picked, also when it is not among the quickest; one no longer there is forgotten', async () => {
    around()
    const stop = await stopAt('start', [7.5, 46.8], { walk, picks: { start: 'a' } })
    expect([stop?.id, stop?.walk_min, names(stop)]).toEqual(['a', 60, 'gfedca'])
    expect((await stopAt('start', [7.5, 46.8], { walk, picks: { start: 'gone' } }))?.id).toBe('g')
  })

  it('leave those with no known walk last', async () => {
    around()
    const stop = await stopAt('start', [7.5, 46.8], { walk: async (a) => (a[0] < 7.0055 ? null : 90) })
    expect([stop?.id, names(stop)]).toEqual(['g', 'gabcd'])
  })

  it('are three far ones when none is near', async () => {
    around(1600)
    const stop = await stopAt('start', [7.51, 46.8], { walk })
    expect([stop?.id, stop?.far, stop?.choices?.length]).toEqual(['g', true, 3])
  })

  it("are the same stop at both ends of a loop, the end's own when picked", async () => {
    around()
    const both = async (picks: object) => (await stopsAt([7.5, 46.8], [7.501, 46.8], { walk, picks })).map((s) => s?.id)
    expect(await both({})).toEqual(['g', 'g'])
    expect(await both({ start: 'd' })).toEqual(['d', 'd'])
    expect(await both({ start: 'd', end: 'e' })).toEqual(['d', 'e'])
  })
})

describe('later connections', () => {
  afterEach(() => vi.unstubAllGlobals())
  const day = '1969-07-20'
  const trip = (depart: string, arrive: string, on = day) => ({ from: { departure: `${on}T${depart}:00+0100` }, to: { arrival: `${on}T${arrive}:00+0100` }, transfers: 0, sections: [] })
  const known = [trip('08:04', '09:40'), trip('08:34', '10:10')].map((c) => toTrip(c)!)
  const stop = { id: '8507492', name: 'Lauterbrunnen', walk_min: 3 } as Stop
  const c = { date: day, origin: 'Bern', start_stop: stop, end_stop: stop, out: known, back: known } as Connections
  const answer = (...connections: object[]) => {
    const asked: URL[] = []
    vi.stubGlobal('fetch', async (input: string) => (asked.push(new URL(input)), Response.json({ connections })))
    return asked
  }

  it('are the next two after the last, without those already there', async () => {
    const asked = answer(trip('08:34', '10:10'), trip('08:34', '10:30'), trip('09:04', '10:40'), trip('09:34', '11:10'))
    expect((await laterTrips(c, 'out')).map((t) => `${t.depart.slice(11, 16)}-${t.arrive.slice(11, 16)}`)).toEqual(['08:34-10:30', '09:04-10:40'])
    expect(['from', 'to', 'date', 'time'].map((p) => asked[0].searchParams.get(p))).toEqual(['Bern', '8507492', day, '08:34'])
  })

  it("are none after the day's last one", async () => {
    const asked = answer(trip('08:34', '10:10'), trip('00:10', '01:00', '1969-07-21'))
    expect(await laterTrips(c, 'back')).toEqual([])
    expect(asked[0].searchParams.get('from')).toBe('8507492')
  })
})

describe('ticket links', () => {
  const stop = (id: string, name: string): Stop => ({ id, name, distance_m: 100, walk_min: 2, lon: null, lat: null })
  const trip = (depart: string): Trip => ({ depart, arrive: depart, transfers: 0, legs: [] })
  const c: Connections = {
    date: '2026-12-12',
    origin: 'Bern',
    origin_id: '8507000',
    start_stop: stop('8507492', 'Lauterbrunnen'),
    end_stop: stop('8507483', 'Grindelwald'),
    out: [],
    back: [],
    back_after: '16:16',
    sbb_out: 'searched-out',
    sbb_back: 'searched-back',
    sbb_app_out: 'app-out',
    sbb_app_back: 'app-back',
  }

  it("leave at the picked connection's time, not the searched one (SP-17)", () => {
    const out = new URL(ticketLink(c, 'out', trip('2026-12-12T09:04:00+01:00'), false)!)
    expect(out.searchParams.get('stops')).toBe('Bern_I8507000~Lauterbrunnen_I8507492')
    expect(out.searchParams.get('day')).toBe('2026-12-12')
    expect(out.searchParams.get('time')).toBe('09_04')
    const back = new URL(ticketLink(c, 'back', trip('2026-12-13T00:10:00+01:00'), false)!) // after midnight: the next day
    expect(back.searchParams.get('stops')).toBe('Grindelwald_I8507483~Bern_I8507000')
    expect(back.searchParams.get('day')).toBe('2026-12-13')
    expect(back.searchParams.get('time')).toBe('00_10')
    const app = new URL(ticketLink(c, 'out', trip('2026-12-12T09:04:00+01:00'), true)!)
    expect(app.searchParams.get('time')).toBe(String(swissTime('2026-12-12', '09:04') / 1000))
  })

  it('fall back to the searched time without a connection, and to none without a stop', () => {
    expect(ticketLink(c, 'out', null, false)).toBe('searched-out')
    expect(ticketLink(c, 'back', null, true)).toBe('app-back')
    expect(ticketLink({ ...c, end_stop: null }, 'back', trip('2026-12-12T17:00:00+01:00'), false)).toBeNull()
  })
})

describe('stationsNear', () => {
  afterEach(() => vi.unstubAllGlobals())
  it('lists the stops nearest first, asked for without the exact position', async () => {
    const at = (name: string, distance: number, id: string | null = name) => ({ id, name, distance, coordinate: { x: 46.95, y: 7.44 } })
    const asked = vi.fn(async (_url: string | URL | Request) => new Response(JSON.stringify({ stations: [at('Bern', 420), at('Bern, Zytglogge', 20), at('Kramgasse 1', 5, null)] })))
    vi.stubGlobal('fetch', asked)
    expect((await stationsNear([7.447449, 46.948012])).map((s) => [s.name, s.distance_m])).toEqual([['Bern, Zytglogge', 20], ['Bern', 420]])
    const url = String(asked.mock.calls[0][0])
    expect(url).toContain('x=46.948&')
    expect(url).not.toMatch(/7\.4474|46\.9480/)
  })
})
