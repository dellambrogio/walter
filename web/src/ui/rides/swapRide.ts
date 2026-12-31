// A ride the other way round: from its end to its start

import type { Ride, RideAlong, RideFacts, RideStage } from '../../data_providers/openstreetmap/api'

function turned<T extends RideFacts & RideAlong>(part: T): T {
  const { traffic } = part
  return {
    ...part, from: part.to, to: part.from, ascent: part.descent, descent: part.ascent, line: [...part.line].reverse(),
    profile: { ...part.profile, elevations: [...part.profile.elevations].reverse() }, ways: [...part.ways].reverse(),
    ...(traffic ? { traffic: { ...traffic, runs: [...traffic.runs].reverse() } } : {}),
  }
}

/** Not a one-way route, a round trip, nor a whole route of several days */
export const canSwap = (ride: Ride, stage: RideStage | null): boolean => !ride.oneway && (stage ? stage.from !== stage.to : !ride.stages && ride.from !== ride.to)

/** The route and the stage of it: of the two, what's ridden is turned. Turned twice, it's as it was */
export const swapRide = (ride: Ride, stage: RideStage | null): [Ride, RideStage | null] => (stage ? [ride, turned(stage)] : [turned(ride), null])
