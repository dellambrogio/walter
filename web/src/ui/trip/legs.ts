import type { Leg, Mode, Trip } from '../../data_providers/sbb/api'

const MODE: Record<string, string> = {
  BUS: 'Bus',
  COACH: 'Bus',
  TRAM: 'Tram',
  FERRY: 'Boat',
  GONDOLA: 'Cable car',
  CABLE_CAR: 'Cable car',
  FUNICULAR: 'Funicular',
  SUBWAY: 'Metro',
  LIFT: 'Lift',
}

/** What a ride is with, for its icon: the SBB's logo for every train, whoever runs it, PostBus's for its own buses, else the kind */
export type RideWith = 'SBB' | 'PostBus' | 'bus' | 'lift' | 'boat' | 'tram'

const KIND: Record<Exclude<Mode, 'WALK'>, RideWith> = {
  RAIL: 'SBB', SUBWAY: 'SBB', BUS: 'bus', COACH: 'bus', EV: 'bus', TRAM: 'tram', FERRY: 'boat', GONDOLA: 'lift', CABLE_CAR: 'lift', FUNICULAR: 'lift', LIFT: 'lift',
}

/** A leg's; null for a walk */
export function rideKind(leg: Leg): RideWith | null {
  if (leg.mode === 'WALK') return null
  const kind = KIND[leg.mode]
  return kind === 'bus' && leg.operator === 'PAG' ? 'PostBus' : kind
}

/** A trip's, in the order they come, each once; no walks */
export const rideKinds = (trip: Trip): RideWith[] => [...new Set(trip.legs.flatMap((leg) => rideKind(leg) ?? []))]

/** Its lines, for a row of icons each with its number: "IC 8", "501"; none for a lift or a boat, whose number is only the timetable's */
export const rideLines = (trip: Trip): { kind: RideWith; line: string }[] => trip.legs.flatMap((leg) => {
  const kind = rideKind(leg)
  return kind ? [{ kind, line: kind === 'lift' || kind === 'boat' || leg.mode === 'EV' ? '' : (leg.line ?? '') }] : []
})

/** A leg's name as people say it: "IC 3", "Bus 541", "Walk" */
export function legName(leg: Leg): string {
  if (leg.mode === 'WALK') return 'Walk'
  const mode = MODE[leg.mode]
  if (!leg.line) return mode ?? leg.mode.toLowerCase()
  return mode && !leg.line.startsWith(mode) ? `${mode} ${leg.line}` : leg.line
}

export const time = (iso: string) => iso.slice(11, 16) // the API sends Swiss local time
export const hoursBetween = (from: string, to: string) => (Date.parse(to) - Date.parse(from)) / 3_600_000
export const changes = (n: number) => (n === 0 ? 'direct' : n === 1 ? '1 change' : `${n} changes`)
export const tripKey = (t: Trip) => `${t.depart}/${t.arrive}`
