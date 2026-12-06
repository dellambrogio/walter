import type { Leg } from '../../data_providers/sbb/api'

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
