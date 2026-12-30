// A stage walked the other way round: from its end to its start

import type { StageDetail } from './types'

/** The stage with its start and end swapped: its line, profile, times, climb and legs too. Its id, its neighbours
 *  on the route and its page stay. Swapped twice, it's as it was. */
export function swapStage(stage: StageDetail): StageDetail {
  const { profile } = stage
  const total = (profile.elevations.length - 1) * profile.step_m
  return {
    ...stage,
    swapped: !stage.swapped,
    from_name: stage.to_name,
    to_name: stage.from_name,
    start: stage.end,
    end: stage.start,
    time_h: stage.time_back_h || stage.time_h, // a few have no time back
    time_back_h: stage.time_h,
    ascent: stage.descent,
    descent: stage.ascent,
    profile: { ...profile, elevations: [...profile.elevations].reverse() },
    legs: stage.legs?.map((leg) => ({ ...leg, from_m: Math.max(0, total - leg.to_m), to_m: total - leg.from_m })).reverse(),
    line: [...stage.line].reverse(),
  }
}

/** What's worked out for a stage goes by this: its plan and its Preview aren't those of the other way round */
export const stageKey = (stage: Pick<StageDetail, 'id' | 'swapped'>) => `stage:${stage.id}${stage.swapped ? ':back' : ''}`
