import { describe, expect, it } from 'vitest'
import { swissTime } from '../data_providers/sbb/clock'
import type { Connections, Stop, Trip } from '../data_providers/sbb/types'
import { sbbAppLink, sbbLink, ticketLink } from './sbb'

describe('the timetable', () => {
  it('links the same search in the SBB Mobile app, by name, the time in Unix seconds', () => {
    const link = new URL(sbbAppLink({ id: '8503000', name: 'Zürich HB' }, { id: null, name: 'Grindelwald Terminal' }, '2026-12-08', '07:35'))
    expect(link.origin + link.pathname).toBe('https://app.sbbmobile.ch/timetable')
    expect(link.searchParams.get('from')).toBe('Zürich HB')
    expect(link.searchParams.get('to')).toBe('Grindelwald Terminal')
    expect(link.searchParams.get('time')).toBe('1796711700') // 07:35 in Switzerland, winter time (UTC+1)
    expect(link.searchParams.get('timemode')).toBe('departure')
  })

  it('links a stop without an id by its name alone', () => {
    const link = new URL(sbbLink({ id: null, name: 'Zürich HB' }, { id: '8507492', name: 'Lauterbrunnen' }, '1969-07-20', '07:35'))
    expect(link.searchParams.get('stops')).toBe('Zürich HB~Lauterbrunnen_I8507492')
    expect(link.searchParams.get('time')).toBe('07_35')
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
