// Live public transport connections from transport.opendata.ch, asked by the browser: for a hike from
// `start` to `end`, the way there to the stop nearest the start and back from the one nearest the end, on a
// chosen date (so it knows the winter timetable, closed lifts and rail replacement buses).
// Only stop names, coordinates of public trail ends and the start station go to the service.

import type { Connections, Leg, Lift, Mode, Station, Stop, Trip } from './types'
import { hhmm } from './clock'
import { track } from '../../ui/shared/activity'
import type { LonLat } from '../swisstopo/geo'

const API = 'https://transport.opendata.ch/v1'
// The sbb.ch timetable, as SBB's deep-linking guide describes it (company.sbb.ch, "Deep Linking SBB Fahrplan"):
// stops by timetable id, values as JSON. The old fahrplan.xhtml?von=&nach= links still open on a computer, but
// not on a phone (the mobile site and the SBB app don't read them), so they're only the fallback without ids.
const SBB = 'https://www.sbb.ch/en'
const SBB_OLD = 'https://www.sbb.ch/en/buying/pages/fahrplan/fahrplan.xhtml'
const CACHE_MS = 5 * 60_000
const OPTIONS = 4 // connections each way
export const MAX_STOP_M = 1500 // a stop further than this from the trailhead isn't "at" the hike
const WALK_M_PER_MIN = 4000 / 60 // between the stop and the trailhead, on the flat
export const LIFT_STATION_M = 300 // a lift station this close to a trail end serves it
// A ride's speed by kind (m/s), and the wait for it: lifts outside the timetable have no times of their own
const LIFT_SPEED: Record<string, number> = { cable_car: 8, gondola: 5, chairlift: 2.5, lift: 2 }
const LIFT_WAIT_MIN = 5

// transport.opendata.ch categories -> the modes the client knows (OTP's names, from the travel times)
const MODES: Record<string, Mode> = {
  ...Object.fromEntries(['B', 'BUS', 'NFB', 'KB', 'BN', 'BP'].map((c) => [c, 'BUS'])),
  ...Object.fromEntries(['T', 'TRAM', 'NFT'].map((c) => [c, 'TRAM'])),
  ...Object.fromEntries(['BAT', 'BAV', 'FAE'].map((c) => [c, 'FERRY'])),
  ...Object.fromEntries(['PB', 'GB', 'LB', 'SL', 'SB', 'ASC'].map((c) => [c, 'CABLE_CAR'])),
  FUN: 'FUNICULAR',
  M: 'SUBWAY',
}

export type { Station }

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the service's JSON, read defensively
type Json = Record<string, any>

const cache = new Map<string, { at: number; body: Promise<Json> }>()

async function get(path: string, params: Record<string, string | number>, signal?: AbortSignal): Promise<Json> {
  const url = `${API}/${path}?${new URLSearchParams(Object.entries(params).map(([k, v]) => [k, String(v)]))}`
  const hit = cache.get(url)
  if (hit && Date.now() - hit.at < CACHE_MS) return hit.body
  const body = track('Public transport', fetch(url, { signal }).then((r) => {
    if (!r.ok) throw new Error(`transport.opendata.ch: ${r.status}`)
    return r.json() as Promise<Json>
  }))
  cache.set(url, { at: Date.now(), body })
  body.catch(() => cache.delete(url))
  return body
}

/** Station names for the start station search. */
export async function findStations(query: string, signal?: AbortSignal): Promise<Station[]> {
  const body = await get('locations', { query, type: 'station' }, signal)
  return (body.stations ?? [])
    .filter((s: Json) => s.id && s.coordinate?.x != null)
    .map((s: Json) => ({ name: s.name, lat: s.coordinate.x, lon: s.coordinate.y }))
}

/** The nearest public transport stop (any mode, a lift station too); addresses have no id. */
export async function nearestStop([lon, lat]: LonLat, signal?: AbortSignal): Promise<Stop | null> {
  const body = await get('locations', { x: lat, y: lon, type: 'station' }, signal)
  for (const s of body.stations ?? []) {
    if (s.id && s.distance != null && s.distance <= MAX_STOP_M) {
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
    }
  }
  return null
}

const metres = ([lon1, lat1]: LonLat, [lon2, lat2]: LonLat) =>
  Math.hypot((lon2 - lon1) * 111_320 * Math.cos((((lat1 + lat2) / 2) * Math.PI) / 180), (lat2 - lat1) * 110_574)

/** The stop at a trail end: the nearest one, or, with none near, the one at the other end of a lift whose station is
 *  at the trail end (the ride and the wait counted in its time) */
export async function stopFor(point: LonLat, lifts: Lift[], signal?: AbortSignal): Promise<Stop | null> {
  const stop = await nearestStop(point, signal)
  if (stop) return stop
  const near = lifts
    .map((lift) => {
      const [a, b] = [lift.line[0], lift.line[lift.line.length - 1]]
      const [da, db] = [metres(point, a), metres(point, b)]
      const up = da <= db ? [...lift.line].reverse() : lift.line // from the far station up to the trail end
      return { lift, far: up[0], up, d: Math.min(da, db) }
    })
    .filter((l) => l.d <= LIFT_STATION_M)
    .sort((x, y) => x.d - y.d)
  for (const { lift, far, up } of near) {
    const below = await nearestStop(far, signal)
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

/** "2026-10-31T08:10:00+0100" -> "2026-10-31T08:10:00+01:00" (Swiss local time, as the service sends it). */
export const isoTime = (stamp: string) => stamp.replace(/([+-]\d{2})(\d{2})$/, '$1:$2')

export function toLeg(section: Json): Leg & { platform: string | null } {
  const journey = section.journey
  const start = section.departure
  const end = section.arrival
  let mode: Mode = 'WALK'
  let line: string | null = null
  if (journey) {
    const category: string = journey.category ?? ''
    const number = String(journey.number ?? '').replace(/^0+/, '')
    mode = MODES[category] ?? (category === 'EV' ? 'EV' : 'RAIL')
    if (mode === 'EV') line = 'Rail replacement bus'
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
async function search(from: string, to: string, date: string, at: string, signal?: AbortSignal): Promise<Search> {
  const body = await get('connections', { from, to, date, time: at, isArrivalTime: 0, limit: OPTIONS }, signal)
  const trips = (body.connections ?? []).map(toTrip).filter((t: Trip | null): t is Trip => t !== null)
  const place = (p: Json): Place | null => (p?.name ? { id: p.id ?? null, name: p.name } : null)
  // Late searches run into the night: a trip leaving after midnight is no way home from a day hike
  return { trips: trips.filter((t: Trip) => t.depart.slice(0, 10) === date), from: place(body.from), to: place(body.to) }
}

/**
 * Ready for the way back after the earliest arrival: walk to the start, hike and pause, walk to the stop.
 * The trip planner does the same sum for the connection it picked. Mid-afternoon if there's no way there.
 */
export function finishTime(out: Trip[], timeH: number, start: Stop | null, end: Stop | null, pauseMin = 0): string {
  if (!out.length) return '15:00'
  const first = out.map((t) => t.arrive).sort()[0]
  const arrival = Number(first.slice(11, 13)) * 60 + Number(first.slice(14, 16))
  const walks = (start?.walk_min ?? 0) + (end?.walk_min ?? 0)
  return hhmm(arrival + walks + Math.floor(timeH * 60) + pauseMin)
}

/** The same search on sbb.ch, departing at `at`: by stop ids when both are known, else the old link by name */
export function sbbLink(from: Place, to: Place, date: string, at: string): string {
  if (from.id && to.id) {
    const stop = (p: Place) => ({ value: p.id, type: 'ID', label: p.name })
    const params: Record<string, unknown> = { stops: [stop(from), stop(to)], date, time: at, moment: 'DEPARTURE' }
    const query = Object.entries(params).map(([k, v]) => `${k}=${encodeURIComponent(JSON.stringify(v))}`)
    return `${SBB}?${query.join('&')}`
  }
  const [y, m, d] = date.split('-')
  const params = new URLSearchParams({ von: from.name, nach: to.name, datum: `${d}.${m}.${y}`, zeit: at, an: 'false', suche: 'true' })
  return `${SBB_OLD}?${params}`
}

/** Connections for a hike from `start` to `end` taking `timeH` hours, from and back to `station`. */
export async function dayConnections(
  station: Station,
  start: LonLat,
  end: LonLat,
  timeH: number,
  date: string,
  backAfter: string | null,
  pauseMin: number,
  signal?: AbortSignal,
  lifts: Lift[] = [],
): Promise<Connections> {
  const departure = station.departure || '08:00'
  const [startStop, endStop] = await Promise.all([stopFor(start, lifts, signal), stopFor(end, lifts, signal)])
  const there = startStop ? await search(station.name, startStop.id, date, departure, signal) : null
  const out = there?.trips ?? []
  const ready = backAfter ?? finishTime(out, timeH, startStop, endStop, pauseMin)
  const home = endStop ? await search(endStop.id, station.name, date, ready, signal) : null
  const back = home?.trips ?? []
  // The start station's id comes from the search (the settings keep only its name)
  const origin: Place = { id: there?.from?.id ?? home?.to?.id ?? null, name: station.name }
  return {
    date,
    origin: station.name,
    start_stop: startStop,
    end_stop: endStop,
    out,
    back,
    back_after: ready,
    sbb_out: startStop ? sbbLink(origin, startStop, date, departure) : null,
    sbb_back: endStop ? sbbLink(endStop, origin, date, ready) : null,
  }
}
