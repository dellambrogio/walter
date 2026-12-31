// The hike, ride or ski trail being planned: one at a time, kept in this browser, as a phone reloads a page left for a while

import { useCallback, useEffect, useState } from 'react'
import { fetchRide, fetchTrail } from '../../data_providers/openstreetmap/api'
import { fetchStage, swapStage } from '../../data_providers/swissmobility/api'
import { rideOf } from '../rides/rideText'
import type { Suggests } from '../suggest/outing'
import { hikeWay, rideWay, trailWay, type PlannedWay } from './plannedWay'

/** Day, Travel, Check, Ready */
export type PlanStep = 0 | 1 | 2 | 3
/** of: what it is; where: the activity's list it was planned in, whose Plan it is */
type Kept = { id: string; of: Suggests; where: Suggests; back: boolean; step: PlanStep; day: string }

const KINDS: Suggests[] = ['hikes', 'rides', 'trails']
const OF: Record<PlannedWay['kind'], Suggests> = { hike: 'hikes', ride: 'rides', ski: 'trails', sledge: 'trails' }
const KEY = 'walter.mobile.plan'

/** What was kept, if it still makes sense: not a day that's gone by */
export function readKept(raw: string | null, today: string): Kept | null {
  try {
    const k = JSON.parse(raw ?? 'null') as Partial<Kept> | null
    if (!k || typeof k.id !== 'string' || typeof k.day !== 'string') return null
    const gone = k.day < today
    const of = KINDS.includes(k.of as Suggests) ? k.of! : 'hikes' // from before there were others
    return { id: k.id, of, where: KINDS.includes(k.where as Suggests) ? k.where! : of, back: k.back === true, step: !gone && [0, 1, 2, 3].includes(k.step as number) ? (k.step as PlanStep) : 0, day: k.day }
  } catch {
    return null
  }
}

function load(today: string): Kept | null {
  try {
    return readKept(localStorage.getItem(KEY), today)
  } catch {
    return null
  }
}

async function fetchWay({ id, of, back }: Kept, signal: AbortSignal): Promise<PlannedWay | null> {
  if (of === 'trails') return trailWay(await fetchTrail(id, signal))
  if (of === 'hikes') return fetchStage(id, signal).then((s) => hikeWay(back ? swapStage(s) : s))
  const ride = rideOf(id)
  if (!ride) return null
  const found = await fetchRide(ride.route, signal)
  return rideWay(ride.route, found, found.stages?.find((s) => s.nr === ride.stage) ?? null)
}

export function usePlannedWay(today: string, day: string, onDay: (day: string) => void) {
  const [kept] = useState(() => load(today))
  const [way, setWay] = useState<PlannedWay | null>(null)
  const [where, setWhere] = useState<Suggests>(kept?.where ?? 'hikes')
  const [step, setStep] = useState<PlanStep>(kept?.step ?? 0)
  const [loading, setLoading] = useState(!!kept)
  useEffect(() => {
    if (!kept) return
    const controller = new AbortController()
    fetchWay(kept, controller.signal)
      .then((found) => {
        if (!found || controller.signal.aborted) return
        setWay((now) => now ?? found)
        if (kept.step > 0) onDay(kept.day)
      })
      .catch(() => {}) // gone from the bundle, or not reachable: nothing planned
      .finally(() => !controller.signal.aborted && setLoading(false))
    return () => controller.abort()
    // once, with what was kept at the start
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kept])
  useEffect(() => {
    if (loading) return
    try {
      if (way) localStorage.setItem(KEY, JSON.stringify({ id: way.id, of: OF[way.kind], where, back: way.back, step, day } satisfies Kept))
      else localStorage.removeItem(KEY)
    } catch {
      // storage blocked: the plan lasts for the visit
    }
  }, [loading, way, where, step, day])
  const plan = useCallback((next: PlannedWay | null, at: PlanStep = 0, list?: Suggests) => {
    setWay(next)
    if (list) setWhere(list)
    setStep(at)
  }, [])
  return { way, where, step, setStep, plan }
}
