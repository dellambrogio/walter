// The closures and detours on a cycling, mountain bike or skating route, as the cantons report them to SchweizMobil

import { useMemo } from 'react'
import { RIDE_CLOSURES_LAYERS, type Closure } from '../../data_providers/geoadmin/api'
import type { Ride, RideKind, RideStage } from '../../data_providers/openstreetmap/api'
import { lasting, useClosuresOnWay, type OnWay } from '../route/closedWay'

export type RideClosure = { bad: boolean; text: string; closure: Closure }

/** In words, those without a way around first. bad: closed, with no official detour */
export function rideClosures(found: OnWay[]): RideClosure[] {
  return found
    .map(({ closure: c, detour }) => {
      const why = [c.reason === 'Other' ? null : c.reason?.toLowerCase(), lasting(c)].filter(Boolean).join(', ')
      const what = c.kind === 'detour' ? 'Detour' : detour ? 'Closed, with a detour' : 'Closed'
      return { bad: c.kind === 'closure' && !detour, text: `${what}: ${c.title}${why ? ` (${why})` : ''}`, closure: c }
    })
    .sort((a, b) => Number(b.bad) - Number(a.bad))
}

/** "2 closures and 1 detour on the way" */
export function closuresCount(closures: RideClosure[]): string {
  const detours = closures.filter((c) => c.closure.kind === 'detour').length
  const count = (n: number, one: string) => n > 0 && `${n} ${one}${n === 1 ? '' : 's'}`
  return `${[count(closures.length - detours, 'closure'), count(detours, 'detour')].filter(Boolean).join(' and ')} on the way`
}

/** On a route or a stage of it; null while they're asked; 'failed': the service can't be reached */
export function useRideClosures(kind: RideKind, ride: Ride | RideStage | null, day: string): RideClosure[] | null | 'failed' {
  // A whole route's by its stages: its own line leaves out the branches (the Graubünden-Route's to Bellinzona)
  const line = useMemo(() => (ride && 'stages' in ride && ride.stages ? ride.stages.flatMap((s) => s.line) : (ride?.line ?? null)), [ride])
  const found = useClosuresOnWay(line, day, RIDE_CLOSURES_LAYERS[kind])
  return useMemo(() => (Array.isArray(found) ? rideClosures(found) : found), [found])
}
