// The hike being planned on the phone: one at a time, kept in this browser, as a phone reloads a page left for a while

import { useCallback, useEffect, useState } from 'react'
import { fetchStage, swapStage, type StageDetail } from '../../data_providers/swissmobility/api'

/** Day, Travel, Check, Ready */
export type PlanStep = 0 | 1 | 2 | 3
type Kept = { id: string; back: boolean; step: PlanStep; day: string }

const KEY = 'walter.mobile.plan'

/** What was kept, if it still makes sense: not a day that's gone by */
export function readKept(raw: string | null, today: string): Kept | null {
  try {
    const k = JSON.parse(raw ?? 'null') as Partial<Kept> | null
    if (!k || typeof k.id !== 'string' || typeof k.day !== 'string') return null
    const gone = k.day < today
    return { id: k.id, back: k.back === true, step: !gone && [0, 1, 2, 3].includes(k.step as number) ? (k.step as PlanStep) : 0, day: k.day }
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

export function usePlannedHike(today: string, day: string, onDay: (day: string) => void) {
  const [kept] = useState(() => load(today))
  const [stage, setStage] = useState<StageDetail | null>(null)
  const [step, setStep] = useState<PlanStep>(kept?.step ?? 0)
  const [loading, setLoading] = useState(!!kept)
  useEffect(() => {
    if (!kept) return
    const controller = new AbortController()
    fetchStage(kept.id, controller.signal)
      .then((s) => {
        setStage((now) => now ?? (kept.back ? swapStage(s) : s))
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
      if (stage) localStorage.setItem(KEY, JSON.stringify({ id: stage.id, back: !!stage.swapped, step, day } satisfies Kept))
      else localStorage.removeItem(KEY)
    } catch {
      // storage blocked: the plan lasts for the visit
    }
  }, [loading, stage, step, day])
  const plan = useCallback((next: StageDetail | null, at: PlanStep = 0) => {
    setStage(next)
    setStep(at)
  }, [])
  return { stage, step, setStep, plan }
}
