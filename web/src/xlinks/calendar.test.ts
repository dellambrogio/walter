import { describe, expect, it } from 'vitest'
import type { Trip } from '../data_providers/sbb/api'
import { googleCalendarLink, outlookCalendarLink, planIcs, planNotes } from './calendar'
import type { DayPlan } from '../ui/trip/dayPlan'

const trip = (depart: string, arrive: string, from: string, to: string): Trip => ({
  depart: `2026-12-08T${depart}:00+01:00`,
  arrive: `2026-12-08T${arrive}:00+01:00`,
  transfers: 1,
  legs: [
    { mode: 'RAIL', line: 'IC 3', from, to: 'Sargans', depart, arrive: '08:58' },
    { mode: 'BUS', line: '441', from: 'Sargans', to, depart: '09:05', arrive },
  ],
})

const plan: DayPlan = {
  day: '2026-12-08',
  title: 'Hike: Weisstannen, Oberdorf → Elm',
  origin: 'Zürich HB',
  startStop: 'Weisstannen, Oberdorf',
  endStop: 'Elm, Station',
  out: trip('07:35', '09:40', 'Zürich HB', 'Weisstannen, Oberdorf'),
  back: trip('17:20', '19:10', 'Elm, Station', 'Zürich HB'),
  hike: { start: 9 * 60 + 45, end: 16 * 60 + 45, lunch: 45, time_h: 6.25 },
  readyAt: 16 * 60 + 50,
  url: 'https://example.org/walter/#stage=1.03',
}

describe('the day in the calendar', () => {
  it('spans leaving the station to being back, in UTC', () => {
    const ics = planIcs(plan, new Date('2026-12-06T12:00:00Z'))
    expect(ics).toContain('DTSTART:20261208T063500Z')
    expect(ics).toContain('DTEND:20261208T181000Z')
    expect(ics).toContain('SUMMARY:Hike: Weisstannen\\, Oberdorf → Elm')
    expect(ics.endsWith('END:VCALENDAR\r\n')).toBe(true)
    // No line longer than 75 octets
    for (const line of ics.split('\r\n')) expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
  })

  it('ends at the stop after the hike without a way back', () => {
    expect(planIcs({ ...plan, back: null })).toContain('DTEND:20261208T155000Z')
  })

  it('is the hike alone without public transport, in Swiss time all year', () => {
    const alone = { ...plan, out: null, back: null, tickets: undefined, readyAt: plan.hike.end }
    expect(planIcs(alone)).toContain('DTSTART:20261208T084500Z')
    expect(planIcs(alone)).toContain('DTEND:20261208T154500Z')
    expect(planIcs({ ...alone, day: '2026-07-08' })).toContain('DTSTART:20260708T074500Z')
    expect(planNotes(alone).split('\n')).toEqual([expect.stringMatching(/^09:45–16:45 Hike: /), '', plan.url])
  })

  it('says a ride is one', () => {
    const notes = planNotes({ ...plan, kind: 'ride', back: null })
    expect(notes).toContain('(6 h 15 riding, lunch 45 min)')
    expect(notes).toContain('No connection back after the ride')
  })

  it('lists the trips, their legs and the hike in the notes', () => {
    const notes = planNotes(plan)
    expect(notes).toContain('07:35–09:40 Zürich HB → Weisstannen, Oberdorf (2 h 05, 1 change)')
    expect(notes).toContain('  09:05 Bus 441 → Weisstannen, Oberdorf')
    expect(notes).toContain('09:45–16:45 Hike: Weisstannen, Oberdorf → Elm (6 h 15 hiking, lunch 45 min)')
    expect(notes).toContain('17:20–19:10 Elm, Station → Zürich HB')
  })

  it('has the ticket links under each trip, whole in every calendar', () => {
    const link = (way: string) => ({ app: `https://app.sbbmobile.ch/timetable?from=${way}&to=B`, web: `https://www.sbb.ch/en?stops=${way}` })
    const withTickets = { ...plan, tickets: { out: link('out'), back: link('back') } }
    const notes = planNotes(withTickets)
    const at = (s: string) => notes.indexOf(s)
    expect(at('Ticket in the SBB app: https://app.sbbmobile.ch/timetable?from=out&to=B\n')).toBeGreaterThan(at('07:35–09:40'))
    expect(at('Ticket on sbb.ch: https://www.sbb.ch/en?stops=out\n')).toBeLessThan(at('09:45–16:45'))
    expect(at('app.sbbmobile.ch/timetable?from=back')).toBeGreaterThan(at('17:20–19:10'))
    expect(new URL(googleCalendarLink(withTickets)).searchParams.get('details')).toBe(notes)
    expect(planIcs(withTickets).replaceAll('\r\n ', '')).toContain('Ticket on sbb.ch: https://www.sbb.ch/en?stops=back')
    expect(planNotes({ ...withTickets, back: null })).not.toContain('from=back') // no way back: no ticket for it
    expect(planNotes(plan)).not.toContain('Ticket')
  })

  it('gives the same event to Google Calendar', () => {
    const url = new URL(googleCalendarLink(plan))
    expect(url.searchParams.get('dates')).toBe('20261208T063500Z/20261208T181000Z')
    expect(url.searchParams.get('action')).toBe('TEMPLATE')
  })

  it('gives the same event to Outlook', () => {
    const url = new URL(outlookCalendarLink(plan))
    expect(url.origin + url.pathname).toBe('https://outlook.live.com/calendar/0/deeplink/compose')
    expect(url.searchParams.get('startdt')).toBe('2026-12-08T06:35:00.000Z')
    expect(url.searchParams.get('enddt')).toBe('2026-12-08T18:10:00.000Z')
    expect(url.searchParams.get('subject')).toBe(plan.title)
    expect(url.searchParams.get('body')).toBe(planNotes(plan))
  })
})
