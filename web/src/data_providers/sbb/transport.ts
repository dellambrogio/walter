// Live public transport connections from transport.opendata.ch, asked by the browser: for a hike from
// `start` to `end`, the way there to the stop nearest the start and back from the one nearest the end, on a
// chosen date (so it knows the winter timetable, closed lifts and rail replacement buses).
// Only stop names, coordinates of public trail ends and the start station go to the service.

import type { Connections, Leg, Lift, Mode, Station, Stop, Trip } from './types'
import { hhmm } from './clock'
import { track } from '../../ui/shared/loading'
import type { LonLat } from '../swisstopo/geo'
import { metres, WALK_M_PER_MIN, type Walk } from './walk'

const API = 'https://transport.opendata.ch/v1'
// The sbb.ch timetable, in the form sbb.ch itself puts in its address bar (as the lift links do):
// stops=Name_I<id>~Name_I<id>, day=YYYY-MM-DD, time=HH_MM, moment=dep. A stop without an id goes by name. The
// JSON form (stops=[{"value":…,"type":"ID"}]) is no longer read: sbb.ch opens with an empty search.
const SBB = 'https://www.sbb.ch/en'
// The SBB Mobile app's links (the app claims app.sbbmobile.ch; without it the page offers the app). Not documented:
// read from the Android app (6 Dec 2026). Stops by name (it doesn't look ids up), time in Unix seconds, the date in it
const SBB_APP = 'https://app.sbbmobile.ch/timetable'
const CACHE_MS = 5 * 60_000
const OPTIONS = 4 // connections each way
const LATER = 2 // and those added each time later ones are asked for
export const MAX_STOP_M = 1500 // a stop further than this from the trailhead is far: only offered with none nearer
const MAX_FAR_M = 10_000 // and further than this it's no way to the hike at all
const CHOICES = 5 // stops to choose from at an end, the quickest to walk to
const FAR_CHOICES = 3
const LOOP_M = 300 // a hike ending this close to its start is a loop: there and back by the same stop
const AT_STOP_M = 100 // a drawn hike ending this close to its stop is at it: its points move onto the nearest path
export const LIFT_STATION_M = 300 // a lift station this close to a trail end serves it
// A ride's speed by kind (m/s), and the wait for it: lifts outside the timetable have no times of their own
const LIFT_SPEED: Record<string, number> = { cable_car: 8, gondola: 5, chairlift: 2.5, lift: 2 }
const LIFT_WAIT_MIN = 5

// transport.opendata.ch categories -> the modes the client knows (OpenTripPlanner's names)
const MODES: Record<string, Mode> = {
  ...Object.fromEntries(['B', 'BUS', 'NFB', 'KB', 'BN', 'BP'].map((c) => [c, 'BUS'])),
  ...Object.fromEntries(['T', 'TRAM', 'NFT'].map((c) => [c, 'TRAM'])),
  ...Object.fromEntries(['BAT', 'BAV', 'FAE'].map((c) => [c, 'FERRY'])),
  ...Object.fromEntries(['PB', 'GB', 'LB', 'SL', 'SB', 'ASC'].map((c) => [c, 'CABLE_CAR'])),
  FUN: 'FUNICULAR',
  M: 'SUBWAY',
}

export type { Station }

/** The service didn't answer, or not with an answer (down, a 504 without CORS header, offline); the cause is for the console */
export class TimetableError extends Error {
  constructor(cause: unknown) {
    super("The timetable service can't be reached", { cause })
    this.name = 'TimetableError'
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the service's JSON, read defensively
type Json = Record<string, any>

// Requests are shared by URL for a while; one runs to the end even when the caller that started it gives up, so
// another caller waiting on it doesn't get that caller's AbortError (and wait for nothing)
const cache = new Map<string, { at: number; body: Promise<Json> }>()

/** The promise, or an AbortError as soon as this caller's signal aborts */
function until<T>(promise: Promise<T>, signal?: AbortSignal): Promise<T> {
  if (!signal) return promise
  if (signal.aborted) return Promise.reject(new DOMException('Aborted', 'AbortError'))
  return new Promise<T>((resolve, reject) => {
    const abort = () => reject(new DOMException('Aborted', 'AbortError'))
    signal.addEventListener('abort', abort, { once: true })
    promise.then(resolve, reject).finally(() => signal.removeEventListener('abort', abort))
  })
}

async function get(path: string, params: Record<string, string | number>, signal?: AbortSignal): Promise<Json> {
  const url = `${API}/${path}?${new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]))}`
  const hit = cache.get(url)
  if (hit && Date.now() - hit.at < CACHE_MS) return until(hit.body, signal)
  const body = track('Public transport', fetch(url).then((r) => {
    if (!r.ok) throw new Error(`transport.opendata.ch: ${r.status}`)
    return r.json() as Promise<Json>
  }).catch((e: unknown) => {
    throw new TimetableError(e)
  }))
  cache.set(url, { at: Date.now(), body })
  body.catch(() => cache.delete(url))
  return until(body, signal)
}

/** Station names for the start station search. */
export async function findStations(query: string, signal?: AbortSignal): Promise<Station[]> {
  const body = await get('locations', { query, type: 'station' }, signal)
  return (body.stations ?? [])
    .filter((s: Json) => s.id && s.coordinate?.x != null)
    .map((s: Json) => ({ name: s.name, lat: s.coordinate.x, lon: s.coordinate.y }))
}

/** The public transport stops around a point (any mode, a lift station too), nearest first; addresses have no id. */
async function stopsAround([lon, lat]: LonLat, signal?: AbortSignal): Promise<Stop[]> {
  const body = await get('locations', { x: lat, y: lon, type: 'station' }, signal)
  return (body.stations ?? [])
    .filter((s: Json) => s.id && s.distance != null && s.distance <= MAX_FAR_M)
    .map((s: Json): Stop => {
      const distance = Math.round(s.distance)
      const coordinate = s.coordinate ?? {} // x = latitude, y = longitude, like the query
      return {
        id: s.id,
        name: s.name,
        distance_m: distance,
        walk_min: Math.ceil(distance / WALK_M_PER_MIN),
        lon: coordinate.y ?? null,
        lat: coordinate.x ?? null,
      }
    })
    .sort((a: Stop, b: Stop) => a.distance_m - b.distance_m)
}

/** The stations and stops around where someone is, nearest first. Asked for within about 100 m: enough for this, and
 *  their exact position isn't sent */
export async function stationsNear([lon, lat]: LonLat, signal?: AbortSignal): Promise<(Station & { distance_m: number })[]> {
  const round = (degrees: number) => Math.round(degrees * 1000) / 1000
  const stops = await stopsAround([round(lon), round(lat)], signal)
  return stops.flatMap(({ name, lon, lat, distance_m }) => (lon === null || lat === null ? [] : [{ name, lon, lat, distance_m }]))
}

const isNear = (stop: Stop) => stop.distance_m <= MAX_STOP_M

/** The nearest stop, if there's one within MAX_STOP_M */
export const nearestStop = async (point: LonLat, signal?: AbortSignal): Promise<Stop | null> =>
  (await stopsAround(point, signal)).find(isNear) ?? null

type End = 'start' | 'end'
/** How the stops at a hike's ends are looked for. `drawn`: one of My Hikes, which can start and end at its stops
 *  (drawnStop); `picks`: the stops picked, by id */
export type StopOptions = { lifts?: Lift[]; walk?: Walk; drawn?: boolean; picks?: { start?: string; end?: string } }

/** These stops with the walk between them and `trail` along the paths, the way it's walked: from the stop at the start,
 *  to it at the end; the quickest first. Without a path the walk stays the straight line's, marked as an estimate (not
 *  at the stop: there's nothing to find), after those known */
async function byWalk(end: End, stops: Stop[], trail: LonLat, { walk, drawn }: StopOptions, signal?: AbortSignal): Promise<Stop[]> {
  const timed = await Promise.all(
    stops.map(async (stop): Promise<Stop> => {
      if (drawn && stop.distance_m <= AT_STOP_M) return drawnStop(stop)!
      if (!walk) return stop
      const at: LonLat | null = stop.lon != null && stop.lat != null ? [stop.lon, stop.lat] : null
      const minutes = at && (await (end === 'start' ? walk(at, trail, signal) : walk(trail, at, signal)))
      if (minutes != null) return { ...stop, walk_min: minutes }
      return stop.distance_m <= AT_STOP_M ? stop : { ...stop, walk_estimated: true }
    }),
  )
  return timed.sort((a, b) => Number(!!a.walk_estimated) - Number(!!b.walk_estimated) || a.walk_min - b.walk_min)
}

/** The stop at the other end of a lift whose station is at the trail end (the ride and the wait counted in its time) */
async function stopByLift(end: End, point: LonLat, options: StopOptions, signal?: AbortSignal): Promise<Stop | null> {
  const near = (options.lifts ?? [])
    .map((lift) => {
      const [a, b] = [lift.line[0], lift.line[lift.line.length - 1]]
      const [da, db] = [metres(point, a), metres(point, b)]
      const up = da <= db ? [...lift.line].reverse() : lift.line // from the far station up to the trail end
      return { lift, far: up[0], up, d: Math.min(da, db) }
    })
    .filter((l) => l.d <= LIFT_STATION_M)
    .sort((x, y) => x.d - y.d)
  for (const { lift, far, up } of near) {
    const stops = (await stopsAround(far, signal)).filter(isNear)
    const [below] = await byWalk(end, stops, far, { walk: options.walk }, signal) // the walk is to the lift's station
    if (!below) continue
    const ride = Math.ceil(lift.length_m / (LIFT_SPEED[lift.kind] ?? 4) / 60) + LIFT_WAIT_MIN
    return {
      ...below,
      walk_min: below.walk_min + ride,
      lift: { name: lift.name, website: lift.website, kind: lift.kind, ride_min: ride, line: up },
    }
  }
  return null
}

/** The stop at a hike's start or end, with those to choose from (`choices`, itself too): the one picked, else the
 *  quickest to walk to. With none near, the one a lift brings there, then the far ones */
export async function stopAt(end: End, point: LonLat, options: StopOptions = {}, signal?: AbortSignal): Promise<Stop | null> {
  const around = await stopsAround(point, signal)
  const near = around.filter(isNear)
  let all: Stop[]
  let offered = CHOICES
  if (near.length) all = await byWalk(end, near, point, options, signal)
  else {
    const lift = await stopByLift(end, point, options, signal)
    const far = (await byWalk(end, around, point, options, signal)).filter((s) => s.id !== lift?.id).map((s) => ({ ...s, far: true }))
    all = lift ? [lift, ...far] : far
    offered = FAR_CHOICES
  }
  const picked = all.find((s) => s.id === options.picks?.[end])
  const choices = all.slice(0, offered)
  if (picked && !choices.includes(picked)) choices.push(picked)
  const stop = picked ?? choices[0]
  return stop ? { ...stop, choices } : null
}

/** The stops at a hike's two ends; a loop's are the same one, unless another is picked at one end */
export async function stopsAt(start: LonLat, end: LonLat, options: StopOptions = {}, signal?: AbortSignal): Promise<[Stop | null, Stop | null]> {
  const { picks = {} } = options
  if (metres(start, end) > LOOP_M) return Promise.all([stopAt('start', start, options, signal), stopAt('end', end, options, signal)])
  const first = await stopAt('start', start, { ...options, picks: { start: picks.start ?? picks.end } }, signal)
  return [first, await stopAt('end', end, { ...options, picks: { end: picks.end ?? first?.id } }, signal)]
}

/** A drawn hike's stop: at the hike's end, there's no walk left to add, as the hike's own time has it */
export const drawnStop = (stop: Stop | null): Stop | null =>
  stop && !stop.lift && stop.distance_m <= AT_STOP_M ? { ...stop, walk_min: 0, walk_estimated: false } : stop

/** "2026-10-31T08:10:00+0100" -> "2026-10-31T08:10:00+01:00" (Swiss local time, as the service sends it). */
export const isoTime = (stamp: string) => stamp.replace(/([+-]\d{2})(\d{2})$/, '$1:$2')

// A trip's id says what it is by its number: 91 trains, 92 and 96 buses, 93 lifts (seen on 31 Dec 2026)
const LIFT_TRIP = /^\.ojp-93-/

export function toLeg(section: Json): Leg & { platform: string | null } {
  const journey = section.journey
  const start = section.departure
  const end = section.arrival
  let mode: Mode = 'WALK'
  let line: string | null = null
  if (journey) {
    const category: string = journey.category ?? ''
    const number = String(journey.number ?? '').replace(/^0+/, '')
    // Many lifts come without a category (Titlis, Grindelwald-First, Stoos)
    mode = MODES[category] ?? (category === 'EV' ? 'EV' : !category && LIFT_TRIP.test(journey.trip?.id ?? '') ? 'LIFT' : 'RAIL')
    if (mode === 'EV') line = 'Rail replacement bus'
    else if (mode === 'LIFT') line = null // its number is only the timetable's
    // Long-distance trains carry a train number, not a line: show the category only (IC, IR)
    else if (mode === 'RAIL') line = number && number.length <= 3 ? `${category} ${number}` : category
    else line = number || null
  }
  return {
    mode,
    line,
    from: start.station.name,
    to: end.station.name,
    depart: start.departure ? isoTime(start.departure).slice(11, 16) : '',
    arrive: end.arrival ? isoTime(end.arrival).slice(11, 16) : '',
    delay: start.delay ?? null,
    platform: start.platform ?? null,
    ...(journey?.operator && { operator: journey.operator as string }),
  }
}

export function toTrip(connection: Json): Trip | null {
  const depart = connection.from?.departure
  const arrive = connection.to?.arrival
  if (!depart || !arrive) return null
  return {
    depart: isoTime(depart),
    arrive: isoTime(arrive),
    transfers: connection.transfers ?? 0,
    legs: (connection.sections ?? []).map(toLeg),
    from_id: connection.from?.station?.id ?? null,
    to_id: connection.to?.station?.id ?? null,
  }
}

type Place = { id: string | null; name: string }
type Search = { trips: Trip[]; from: Place | null; to: Place | null }

/** The trips, and both ends as the timetable understood them (with their ids, for the sbb.ch link) */
async function search(from: string, to: string, date: string, at: string, signal?: AbortSignal, arrival = false): Promise<Search> {
  const body = await get('connections', { from, to, date, time: at, isArrivalTime: arrival ? 1 : 0, limit: OPTIONS }, signal)
  const trips = (body.connections ?? []).map(toTrip).filter((t: Trip | null): t is Trip => t !== null)
  const place = (p: Json): Place | null => (p?.name ? { id: p.id ?? null, name: p.name } : null)
  // Late searches run into the night: a trip leaving after midnight is no way home from a day hike
  return { trips: trips.filter((t: Trip) => t.depart.slice(0, 10) === date), from: place(body.from), to: place(body.to) }
}

/**
 * Ready for the way back after the earliest arrival: walk to the start, hike and pause, walk to the stop.
 * The trip planner does the same sum for the connection it picked. Mid-afternoon if there's no way there.
 */
export function finishTime(out: Pick<Trip, 'arrive'>[], timeH: number, start: Stop | null, end: Stop | null, pauseMin = 0): string {
  if (!out.length) return '15:00'
  const first = out.map((t) => t.arrive).sort()[0]
  const arrival = Number(first.slice(11, 13)) * 60 + Number(first.slice(14, 16))
  const walks = (start?.walk_min ?? 0) + (end?.walk_min ?? 0)
  return hhmm(arrival + walks + Math.floor(timeH * 60) + pauseMin)
}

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

/** "2026-12-08", "07:35" in Switzerland -> epoch ms, wherever the browser is */
export function swissTime(date: string, at: string): number {
  const [y, m, d] = date.split('-').map(Number)
  const [h, min] = at.split(':').map(Number)
  const asUtc = Date.UTC(y, m - 1, d, h, min)
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Zurich', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
  }).formatToParts(new Date(asUtc))
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value)
  const swissAsUtc = Date.UTC(part('year'), part('month') - 1, part('day'), part('hour'), part('minute'))
  return asUtc - (swissAsUtc - asUtc) // Swiss time is UTC + that offset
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

/** As far from the start station as another stop of the same place can be: "Bern, Bahnhof" is Bern */
const HOME_M = 300
const isHome = (stop: Stop | null, station: Station) =>
  !!stop && (stop.name === station.name || (stop.lon != null && stop.lat != null && metres([stop.lon, stop.lat], [station.lon, station.lat]) < HOME_M))

/** Connections for a hike from `start` to `end` taking `timeH` hours, from and back to `station` */
export async function dayConnections(
  station: Station,
  start: LonLat,
  end: LonLat,
  timeH: number,
  date: string,
  backAfter: string | null,
  pauseMin: number,
  signal?: AbortSignal,
  options: StopOptions = {},
): Promise<Connections> {
  const departure = station.departure || '08:00'
  const [startStop, endStop] = await stopsAt(start, end, options, signal)
  const [startsHome, endsHome] = [isHome(startStop, station), isHome(endStop, station)]
  const there = startStop && !startsHome ? await search(station.name, startStop.id, date, departure, signal) : null
  const out = there?.trips ?? []
  const ready = backAfter ?? finishTime(startsHome ? [{ arrive: `${date}T${departure}` }] : out, timeH, startStop, endStop, pauseMin)
  const home = endStop && !endsHome ? await search(endStop.id, station.name, date, ready, signal) : null
  const back = home?.trips ?? []
  // The start station's id comes from the search (the settings keep only its name)
  const origin: Place = { id: there?.from?.id ?? home?.to?.id ?? null, name: station.name }
  return {
    date,
    origin: station.name,
    origin_id: origin.id,
    start_stop: startStop,
    end_stop: endStop,
    out,
    back,
    back_after: ready,
    ...(startsHome ? { starts_home: departure } : {}),
    ...(endsHome ? { ends_home: true } : {}),
    sbb_out: startStop && !startsHome ? sbbLink(origin, startStop, date, departure) : null,
    sbb_back: endStop && !endsHome ? sbbLink(endStop, origin, date, ready) : null,
    sbb_app_out: startStop && !startsHome ? sbbAppLink(origin, startStop, date, departure) : null,
    sbb_app_back: endStop && !endsHome ? sbbAppLink(endStop, origin, date, ready) : null,
  }
}

/** The last connections from a station to a stop that arrive by `at`, on that day */
export const tripsArrivingBy = async (from: string, stopId: string, date: string, at: string, signal?: AbortSignal): Promise<Trip[]> =>
  (await search(from, stopId, date, at, signal, true)).trips

/** The next connections one way, after the last of `c`'s, on the same day; none: that was the day's last */
export async function laterTrips(c: Connections, way: 'out' | 'back', signal?: AbortSignal): Promise<Trip[]> {
  const stop = way === 'out' ? c.start_stop : c.end_stop
  const last = c[way].map((t) => t.depart).sort().at(-1)
  if (!stop || !last) return []
  const [from, to] = way === 'out' ? [c.origin, stop.id] : [stop.id, c.origin]
  // From the last one's own minute, as another may leave in it; those already there are left out
  const { trips } = await search(from, to, c.date, last.slice(11, 16), signal)
  const same = (a: Trip) => (b: Trip) => a.depart === b.depart && a.arrive === b.arrive
  return trips.filter((t) => t.depart >= last && !c[way].some(same(t))).slice(0, LATER)
}
