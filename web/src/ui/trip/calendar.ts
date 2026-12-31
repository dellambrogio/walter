// The planned day as a calendar event: an .ics file (Apple Calendar, and any calendar app), a Google Calendar link and an
// Outlook (Microsoft) one. One event from
// leaving the station to being back, with the trips' legs, their ticket links (SBB) and the hike in its notes.

import type { Stop, Trip } from '../../data_providers/sbb/api'
import { hhmm, minutesOf } from '../../data_providers/sbb/clock'
import { formatHours } from '../shared/format'
import { legName } from './legs'
import { isPhone } from '../shared/platform'

/** One way's ticket links (ticketLink). Both, as the event may be made on a computer and opened on a phone */
export type Tickets = { app: string | null; web: string | null }

/** ride: by bike or on skates */
export type DayKind = 'hike' | 'ride' | 'ski' | 'sledge'

export type DayPlan = {
  day: string // "YYYY-MM-DD"
  title: string // "Hike: Weisstannen → Elm"
  kind?: DayKind // a hike unless said
  origin: string
  startStop: string
  endStop: string
  out: Trip | null // null: without public transport, or it starts at home
  back: Trip | null
  home?: { start: boolean; end: boolean } // by public transport, but it starts or ends at the start station: nothing to take
  hike: { start: number; end: number; lunch: number; time_h: number } // minutes since midnight of the day
  readyAt: number // at the stop after the hike
  url: string // back to this plan in Walter
  tickets?: { out: Tickets; back: Tickets } // to buy the tickets of the picked connections
  stops?: { start: Stop | null; end: Stop | null } // where the rides end and start, and the walks (and lifts) to the trail
}

/** What the day is planned around, in words */
const WORDS: Record<DayKind, { one: string; doing: string }> = {
  hike: { one: 'hike', doing: 'hiking' }, ride: { one: 'ride', doing: 'riding' }, ski: { one: 'ski trail', doing: 'skiing' }, sledge: { one: 'sledge run', doing: 'sledging' },
}
export const dayWord = ({ kind = 'hike' }: { kind?: DayKind }) => WORDS[kind].one
export const dayDoing = ({ kind = 'hike' }: { kind?: DayKind }) => WORDS[kind].doing

/** Not the one without public transport */
export const byTransit = (plan: DayPlan) => !!(plan.out || plan.back || plan.home)

const changes = (n: number) => (n === 0 ? 'direct' : n === 1 ? '1 change' : `${n} changes`)

/** Switzerland's UTC offset on a day, "+01:00" */
const swissOffset = (day: string) =>
  new Intl.DateTimeFormat('en', { timeZone: 'Europe/Zurich', timeZoneName: 'longOffset' }).formatToParts(new Date(`${day}T12:00:00Z`)).find((p) => p.type === 'timeZoneName')?.value.slice(3) || 'Z'

/** The day's time as an instant: minutes since midnight of `day`, at the trip's UTC offset (Swiss time) */
function instant(plan: DayPlan, minutes: number): Date {
  const offset = plan.out ? plan.out.depart.slice(19) || 'Z' : swissOffset(plan.day) // "+01:00"
  return new Date(Date.parse(`${plan.day}T00:00:00${offset}`) + minutes * 60_000)
}

const utc = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '') // 20261208T063500Z

/** When the event starts and ends: leaving the station, and back there (or at the stop after the hike, without a way back); the hike alone without public transport */
function span(plan: DayPlan): [Date, Date] {
  return [plan.out ? new Date(plan.out.depart) : instant(plan, plan.hike.start), plan.back ? new Date(plan.back.arrive) : instant(plan, plan.readyAt)]
}

function tripLines(trip: Trip, from: string, to: string, day: string): string[] {
  const [start, end] = [minutesOf(trip.depart, day), minutesOf(trip.arrive, day)]
  return [
    `${hhmm(start)}–${hhmm(end)} ${from} → ${to} (${formatHours((end - start) / 60)}, ${changes(trip.transfers)})`,
    ...trip.legs.map((leg) => `  ${leg.depart} ${legName(leg)} ${leg.mode === 'WALK' ? 'to' : '→'} ${leg.to}`),
  ]
}

const ticketLines = (tickets?: Tickets): string[] => [
  ...(tickets?.app ? [`  Ticket in the SBB app: ${tickets.app}`] : []),
  ...(tickets?.web ? [`  Ticket on sbb.ch: ${tickets.web}`] : []),
]

/** The event's notes, plain text */
export function planNotes(plan: DayPlan): string {
  const { hike } = plan
  const lunch = hike.lunch ? `, lunch ${hike.lunch} min` : ''
  return [
    ...(plan.out ? [...tripLines(plan.out, plan.origin, plan.startStop, plan.day), ...ticketLines(plan.tickets?.out), ''] : []),
    `${hhmm(hike.start)}–${hhmm(hike.end)} ${plan.title} (${formatHours(hike.time_h)} ${dayDoing(plan)}${lunch})`,
    ...(!byTransit(plan) ? [] : ['', ...(plan.back ? [...tripLines(plan.back, plan.endStop, plan.origin, plan.day), ...ticketLines(plan.tickets?.back)] : [plan.home?.end ? `Back at ${plan.origin}` : `No connection back after the ${dayWord(plan)}`])]),
    '',
    plan.url,
  ].join('\n')
}

// RFC 5545: escape text, and fold lines longer than 75 octets
const text = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n')
function fold(line: string): string {
  const out: string[] = []
  let part = ''
  let octets = 0
  for (const ch of line) {
    const n = new TextEncoder().encode(ch).length
    if (octets + n > (out.length ? 74 : 75)) {
      out.push(part)
      part = ''
      octets = 0
    }
    part += ch
    octets += n
  }
  out.push(part)
  return out.join('\r\n ')
}

/** The day as an iCalendar file */
export function planIcs(plan: DayPlan, now = new Date()): string {
  const [start, end] = span(plan)
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Walter//Hiking day//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${plan.day}-${utc(start)}-${utc(now)}@walter`,
    `DTSTAMP:${utc(now)}`,
    `DTSTART:${utc(start)}`,
    `DTEND:${utc(end)}`,
    `SUMMARY:${text(plan.title)}`,
    `LOCATION:${text(plan.startStop)}`,
    `DESCRIPTION:${text(planNotes(plan))}`,
    `URL:${plan.url}`,
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return lines.map(fold).join('\r\n') + '\r\n'
}

/** The same event in Google Calendar's "add event" page (the Calendar app opens it on Android) */
export function googleCalendarLink(plan: DayPlan): string {
  const [start, end] = span(plan)
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: plan.title,
    dates: `${utc(start)}/${utc(end)}`,
    details: planNotes(plan),
    location: plan.startStop,
  })
  return `https://calendar.google.com/calendar/render?${params}`
}

/** The same event in Outlook on the web's "new event" page (Outlook.com, a Microsoft account) */
export function outlookCalendarLink(plan: DayPlan): string {
  const [start, end] = span(plan)
  const params = new URLSearchParams({
    path: '/calendar/action/compose',
    rru: 'addevent',
    subject: plan.title,
    startdt: start.toISOString(),
    enddt: end.toISOString(),
    body: planNotes(plan),
    location: plan.startStop,
  })
  return `https://outlook.live.com/calendar/0/deeplink/compose?${params}`
}

/** The ways' tooltips, as they work on a phone or a computer */
export const icsTip = () =>
  isPhone() ? 'A calendar file with the trips and the hike: open it, then Calendar' : 'A calendar file (.ics) with the trips and the hike, for Apple Calendar and others'
export const googleTip = () => (isPhone() ? 'In the Google Calendar app' : 'In Google Calendar, in a new tab')
export const outlookTip = () => 'In Outlook on the web, in a new tab'

/** Saves the .ics file; the phone or the computer opens it in its calendar */
export function downloadIcs(plan: DayPlan): void {
  const url = URL.createObjectURL(new Blob([planIcs(plan)], { type: 'text/calendar;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${plan.day} ${plan.title.replace(/[^\p{L}\p{N} _-]+/gu, ' ').replace(/\s+/g, ' ').trim()}.ics`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
