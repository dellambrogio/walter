// A route's or stage's surface and traffic for its shared picture and text (shared/shareCard.ts), in colours for its dark ground

import type { RideAlong, RideKind, RideTraffic, RideWay } from '../../data_providers/openstreetmap/api'
import type { ShareStrip } from '../shared/share'
import { HEAT, WAY_LABEL, rideColor, rideSurfaces, rideTraffic, type Part } from './rideText'

const CARRIED = '#5b5a55' // by bus, train or lift: not ridden, so faint
const GREY = '#a3a29a'

/** Paler by mixing in white: see-through, it'd be darker on the picture's ground */
function paler(color: string, white: number): string {
  const part = (i: number) => Math.round(parseInt(color.slice(i, i + 2), 16) * (1 - white) + 255 * white).toString(16).padStart(2, '0')
  return `#${part(1)}${part(3)}${part(5)}`
}

const TRAFFIC_SHORT: Record<RideTraffic, string> = {
  small: 'Small roads', quiet: 'Quiet', moderate: 'Moderate', busy: 'Busy', beside: 'Beside a road', transport: WAY_LABEL.transport,
}

const strip = <K extends string>(title: string, runs: [K, number][], parts: Part<K>[], label: Record<K, string>, color: Record<K, string>): ShareStrip => ({
  title,
  runs: runs.map(([kind, steps]) => [color[kind], steps]),
  parts: parts.map(({ kind, km, share }) => ({ color: color[kind], text: `${label[kind]} ${share ?? `${km} km`}` })),
})

export function rideStrips(kind: RideKind, ride: RideAlong): ShareStrip[] {
  const own = rideColor(kind)
  const ways: Record<RideWay, string> = { paved: own, unpaved: paler(own, 0.5), singletrail: paler(own, 0.8), unknown: GREY, transport: CARRIED }
  return [
    strip('Surface', ride.ways, rideSurfaces(ride), WAY_LABEL, ways),
    ...(ride.traffic ? [strip('Traffic', ride.traffic.runs, rideTraffic(ride.traffic), TRAFFIC_SHORT, { ...HEAT, beside: GREY, transport: CARRIED })] : []),
  ]
}
