import { afterEach, describe, expect, it, vi } from 'vitest'
import type { DayPlan } from './calendar'
import { dropPlan, planSoon, publishPlan } from './openPlan'

const plan = { day: '2026-12-30' } as DayPlan
const pickOut = () => {}

describe('planSoon', () => {
  afterEach(() => {
    dropPlan('a')
    vi.useRealTimers()
    vi.unstubAllGlobals()
  })

  it('waits for a plan still loading, not for one that is not coming', async () => {
    vi.stubGlobal('window', globalThis)
    expect(await planSoon('a', 1000)).toBeNull()
    publishPlan({ key: 'a', plan: null, loading: true, pickOut })
    expect(await planSoon('b', 1000)).toBeNull()
    const soon = planSoon('a', 1000)
    publishPlan({ key: 'a', plan, loading: false, pickOut })
    expect(await soon).toBe(plan)
  })

  it('gives up after a while', async () => {
    vi.useFakeTimers()
    vi.stubGlobal('window', globalThis)
    publishPlan({ key: 'a', plan: null, loading: true, pickOut })
    const late = planSoon('a', 1000)
    await vi.advanceTimersByTimeAsync(1000)
    expect(await late).toBeNull()
  })
})
