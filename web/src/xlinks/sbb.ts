// Links to the SBB: a connection's or a lift's timetable on sbb.ch, and in the SBB Mobile app, to buy the ticket

import { swissTime } from '../data_providers/sbb/clock'
import type { Connections, Trip } from '../data_providers/sbb/types'

// The sbb.ch timetable, in the form sbb.ch itself puts in its address bar (as the lift links do):
// stops=Name_I<id>~Name_I<id>, day=YYYY-MM-DD, time=HH_MM, moment=dep. A stop without an id goes by name. The
// JSON form (stops=[{"value":…,"type":"ID"}]) is no longer read: sbb.ch opens with an empty search.
const SBB = 'https://www.sbb.ch/en'
// The SBB Mobile app's links (the app claims app.sbbmobile.ch; without it the page offers the app). Not documented:
// read from the Android app (6 Dec 2026). Stops by name (it doesn't look ids up), time in Unix seconds, the date in it
const SBB_APP = 'https://app.sbbmobile.ch/timetable'

export type Place = { id: string | null; name: string }

/** The same search on sbb.ch, departing at `at`: each stop by name and timetable id, or by name alone */
export function sbbLink(from: Place, to: Place, date: string, at: string): string {
  const stop = (p: Place) => (p.id ? `${p.name}_I${p.id}` : p.name)
  const params = new URLSearchParams({ stops: `${stop(from)}~${stop(to)}`, day: date, time: at.replace(':', '_'), moment: 'dep' })
  return `${SBB}?${params}`
}

/** The same search in the SBB Mobile app, departing at `at` (Swiss time) on `date` */
export function sbbAppLink(from: Place, to: Place, date: string, at: string): string {
  const time = String(Math.round(swissTime(date, at) / 1000))
  return `${SBB_APP}?${new URLSearchParams({ from: from.name, to: to.name, time, timemode: 'departure' })}`
}

/** The Tickets link of one way, sbb.ch or (`app`) the SBB Mobile app: at the picked connection's departure, or
 *  without one at the searched time */
export function ticketLink(c: Connections, way: 'out' | 'back', trip: Trip | null, app: boolean): string | null {
  const stop = way === 'out' ? c.start_stop : c.end_stop
  if (!stop) return null
  if (!trip) return way === 'out' ? (app ? c.sbb_app_out : c.sbb_out) : app ? c.sbb_app_back : c.sbb_back
  const origin: Place = { id: c.origin_id, name: c.origin }
  const [from, to] = way === 'out' ? [origin, stop] : [stop, origin]
  const date = trip.depart.slice(0, 10) // a connection after midnight leaves the next day
  const at = trip.depart.slice(11, 16)
  return app ? sbbAppLink(from, to, date, at) : sbbLink(from, to, date, at)
}

/** A lift's trip up (its stops as sbb.ch has them), on `day` if it's one to come, else sbb.ch's default, now */
export function sbbLiftLink(stops: string, day: string, today = localDay(new Date())): string {
  const params = `stops=${encodeURIComponent(stops)}`
  const when = /^\d{4}-\d{2}-\d{2}$/.test(day) && day > today ? `&day=${day}&time=08_00&moment=dep` : ''
  return `${SBB}?${params}${when}`
}

const localDay = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
