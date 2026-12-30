import type { Leg, Trip } from '../../data_providers/sbb/api'

const MODE: Record<string, string> = {
  BUS: 'Bus',
  COACH: 'Bus',
  TRAM: 'Tram',
  FERRY: 'Boat',
  GONDOLA: 'Cable car',
  CABLE_CAR: 'Cable car',
  FUNICULAR: 'Funicular',
  SUBWAY: 'Metro',
}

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
