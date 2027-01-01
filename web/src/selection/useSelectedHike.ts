// The selected hike, ride or ski trail, the same in every tab, and the step its Plan is at: one at a time, kept in this browser, as a phone reloads a page left for a while

import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchRide, fetchTrail } from '../data_providers/openstreetmap/api'
import { fetchStage, swapStage } from '../data_providers/swissmobility/api'
import { rideOf } from '../ui/rides/rideText'
import { fetchMyHike } from '../storage/myHikes'
import { shortDay } from '../ui/shared/dates'
import type { Suggests } from '../ui/suggest/outing'
import { drawnWay, hikeWay, rideWay, trailWay, type PlannedWay } from './plannedWay'

/** Where, Day, Travel, Go? */
export type PlanStep = 0 | 1 | 2 | 3
type Of = Suggests | 'mine'
/** The first step still to do for a hike: Day, or Travel once there's one */
export const nextStep = (day: string): PlanStep => (day ? 2 : 1)
/** What the button that leads there says */
export const nextLabel = (day: string) => (day ? `Plan for ${shortDay(day)}` : 'Choose a day')

/** of: what it is, mine: one of My Hikes; where: the activity's list it was planned in, whose Plan it is */
type Kept = { id: string; of: Of; where: Suggests; back: boolean; at: PlanStep; day: string }

const KINDS: Suggests[] = ['hikes', 'rides', 'trails']
const OF: Record<PlannedWay['kind'], Suggests> = { hike: 'hikes', ride: 'rides', ski: 'trails', sledge: 'trails' }
const ofWay = (way: PlannedWay): Of => (way.mine ? 'mine' : OF[way.kind])
const KEY = 'walter.mobile.plan'

/** What was kept, if it still makes sense: not a day that's gone by */
export function readKept(raw: string | null, today: string): Kept | null {
  try {
    const k = JSON.parse(raw ?? 'null') as (Partial<Kept> & { step?: unknown }) | null
    if (!k || typeof k.id !== 'string' || typeof k.day !== 'string') return null
    const gone = k.day < today
    // Before Where there were Day, Travel, Check and Ready, kept as step
    const at = typeof k.step === 'number' ? Math.min(k.step + 1, 3) : k.at
    const day = gone || k.step === 0 ? '' : k.day // at the first step then: no day picked, tomorrow's was put there
    const of = k.of === 'mine' || KINDS.includes(k.of as Suggests) ? k.of! : 'hikes' // from before there were others
    return { id: k.id, of, where: KINDS.includes(k.where as Suggests) ? k.where! : of === 'mine' ? 'hikes' : of, back: k.back === true, at: [0, 1, 2, 3].includes(at as number) && !(gone && at! > 1) ? (at as PlanStep) : 1, day }
  } catch {
    return null
  }
}

export function loadKept(today: string): Kept | null {
  try {
    return readKept(localStorage.getItem(KEY), today)
  } catch {
    return null
  }
}

async function fetchWay({ id, of, back }: Kept, signal: AbortSignal): Promise<PlannedWay | null> {
  if (of === 'trails') return trailWay(await fetchTrail(id, signal))
  if (of === 'mine') return fetchMyHike(Number(id.slice('hike:'.length))).then((h) => drawnWay({ id: h.id, name: h.name, typed: h.auto_name ? null : h.name, waypoints: h.waypoints }, h))
  if (of === 'hikes') return fetchStage(id, signal).then((s) => hikeWay(back ? swapStage(s) : s))
  const ride = rideOf(id)
  if (!ride) return null
  const found = await fetchRide(ride.route, signal)
  const way = rideWay(ride.route, found, found.stages?.find((s) => s.nr === ride.stage) ?? null)
  return back ? (way?.swap?.() ?? way) : way
}

/** kept: what was there at the start (loadKept); day: the selected one, kept with it */
export function useSelectedHike(kept: Kept | null, day: string) {
  const [way, setWay] = useState<PlannedWay | null>(null)
  const [where, setWhere] = useState<Suggests>(kept?.where ?? 'hikes')
  const [step, setStep] = useState<PlanStep>(kept?.at ?? 0)
  const [loading, setLoading] = useState(!!kept)
  const dropped = useRef(false) // deselected before the kept one was there
  useEffect(() => {
    if (!kept) return
    const controller = new AbortController()
    fetchWay(kept, controller.signal)
      .then((found) => {
        if (found && !controller.signal.aborted && !dropped.current) setWay((now) => now ?? found)
      })
      .catch(() => {}) // gone from the bundle, or not reachable: nothing planned
      .finally(() => !controller.signal.aborted && setLoading(false))
    return () => controller.abort()
  }, [kept])
  useEffect(() => {
    if (loading) return
    try {
      if (way) localStorage.setItem(KEY, JSON.stringify({ id: way.id, of: ofWay(way), where, back: way.back, at: step, day } satisfies Kept))
      else localStorage.removeItem(KEY)
    } catch {
      // storage blocked: the plan lasts for the visit
    }
  }, [loading, way, where, step, day])
  const id = way?.id ?? (loading ? kept?.id : null)
  /** In place of the one before: its Plan starts at the first step still to do. The same one again (also the other way round) stays at its step */
  const select = useCallback((next: PlannedWay, list?: Suggests) => {
    setWay(next)
    if (list) setWhere(list)
    if (next.id !== id) setStep(nextStep(day))
  }, [id, day])
  /** On with the plan: to the first step still to do, or the later one it's at */
  const goOn = useCallback(() => setStep((at) => (day && at > 2 ? at : nextStep(day))), [day])
  /** None any more: its Plan is back to where to go */
  const deselect = useCallback(() => {
    dropped.current = true
    setWay(null)
    setStep(0)
  }, [])
  return { way, where, step, setStep, select, goOn, deselect }
}
