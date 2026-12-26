// What comes out of the Swiss public transport timetable (transport.opendata.ch, on SBB/opentransportdata.swiss
// data; OTP for the precomputed travel times of the personal bundle)

import type { LonLat } from '../swisstopo/geo'

/** How a leg is travelled (OTP's names; 'EV' is a rail replacement bus) */
export type Mode = 'WALK' | 'RAIL' | 'BUS' | 'COACH' | 'TRAM' | 'FERRY' | 'GONDOLA' | 'CABLE_CAR' | 'FUNICULAR' | 'SUBWAY' | 'EV'

/** One part of a trip: one vehicle, or a walk */
export type Leg = {
  mode: Mode
  /** "IC", "S 5", "Rail replacement bus", a bus number; null for walks */
  line: string | null
  /** Stop names */
  from: string
  to: string
  /** "HH:MM", Swiss local time */
  depart: string
  arrive: string
  /** Delay at departure in minutes, live connections only */
  delay?: number | null
}

/** A connection from one stop to another */
export type Trip = {
  /** ISO timestamps with offset, Swiss local time: "2026-10-31T08:10:00+01:00" */
  depart: string
  arrive: string
  transfers: number
  legs: Leg[]
  /** The timetable ids of the first and last stop, live connections only (for the track, ../opentransportdata) */
  from_id?: string | null
  to_id?: string | null
}

/** The reference days of the precomputed travel times */
export type Day = 'sat' | 'sun'
/** Travel to a stage and back on a reference day (personal bundle, OTP from my station) */
export type DayTravel = {
  day: Day
  /** "YYYY-MM-DD" */
  date: string
  out: Trip | null
  back: Trip | null
  /** Each way, the longer of out and back, in hours; null without a connection */
  travel_h: number | null
  /** Leaving the station to back there, hike included, in hours */
  day_h: number | null
}

/** A public transport stop near a trail end (any mode, lift stations too) */
export type Stop = {
  /** The timetable's stop id (e.g. "8507492") */
  id: string
  name: string
  /** Straight line to the trail end (to the lift's other station, with a lift), and the time from the stop to the
   *  trail end: the walk along the paths with its climb, plus the ride and the wait with a lift */
  distance_m: number
  walk_min: number
  /** No path was found: the walk is the straight line's, on the flat */
  walk_estimated?: boolean
  /** Further than 1.5 km from the trail end: offered as there's none nearer */
  far?: boolean
  /** The stops to choose from at this trail end, this one too; the quickest to walk to first */
  choices?: Stop[]
  lon: number | null
  lat: number | null
  /** The lift between the stop and the trail end, when no stop is near the trail end but a lift station is
   *  (lifts not in the timetable, e.g. Monte Carasso–Mornera) */
  lift?: { name: string; website: string | null; kind: string; ride_min: number; line: LonLat[] } | null // line: from the stop's side up to the trail's
}

/** A lift, for trail ends that only a lift reaches: its line, station to station */
export type Lift = { name: string; website: string | null; kind: string; length_m: number; line: LonLat[] }

/** The station trips start and end at, chosen in the settings */
export type Station = {
  name: string
  lon: number
  lat: number
  /** Earliest departure "HH:MM"; 08:00 if not set */
  departure?: string
}

/** The stops at a stage's two ends, whatever the start station: null where there's none for miles (nor a lift) */
export type StageStops = { start: Stop | null; end: Stop | null }

/** Live connections for one hike on a date: there to the stop at the start, back from the one at the end */
export type Connections = {
  /** "YYYY-MM-DD" */
  date: string
  /** The start station's name, and its timetable id when the search gave it (for the ticket links) */
  origin: string
  origin_id: string | null
  /** null: no stop near that end, not even a far one */
  start_stop: Stop | null
  end_stop: Stop | null
  out: Trip[]
  /** Leaving after back_after */
  back: Trip[]
  /** "HH:MM": the given one, or the first arrival plus walks, hiking time and pause */
  back_after: string
  /** The same searches on sbb.ch, to buy a ticket, at the searched times (ticketLink: at a picked connection's) */
  sbb_out: string | null
  sbb_back: string | null
  /** And in the SBB Mobile app (app.sbbmobile.ch: the app opens it on a phone, else a page that offers it) */
  sbb_app_out: string | null
  sbb_app_back: string | null
}
