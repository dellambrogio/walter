// The first hike, ride or ski trail a new visitor sees (firstOuting.ts): looked for while the Welcome is open, so it's there as it closes

import { useEffect, useState } from 'react'
import { fetchWinterStatus } from '../../data_providers/schweizmobil/api'
import type { Origin } from '../../storage/store'
import { fetchPanoramas } from '../search/usePanoramas'
import type { Outing } from '../suggest/outing'
import { firstOutings, type FirstOuting } from './firstOuting'

/** ms to wait for whether the winter trails are open: after that, the best one whatever its status */
const WAIT_MS = 2500

type Options = { on: boolean; outings: Outing[] | null; origin: Origin | null; numbers: Record<string, string> | null }

/** undefined while looking; null when there's none */
export function useFirstOuting({ on, outings, origin, numbers }: Options): FirstOuting | null | undefined {
  const [random] = useState(Math.random)
  const [found, setFound] = useState<{ outings: Outing[]; origin: Origin | null; first: FirstOuting | null } | null>(null)
  useEffect(() => {
    if (!on || !outings) return
    let live = true
    const look = async () => {
      const views = await fetchPanoramas().catch(() => null)
      const all = firstOutings({ outings, origin, views, date: new Date(), random })
      const closed = await Promise.race([
        Promise.all(all.map(({ outing: o }) => isClosed(o, numbers))),
        new Promise<boolean[]>((done) => setTimeout(() => done([]), WAIT_MS)),
      ])
      if (live) setFound({ outings, origin, first: all.find((_, i) => !closed[i]) ?? all[0] ?? null })
    }
    void look()
    return () => {
      live = false
    }
  }, [on, outings, origin, numbers, random])
  return found && found.outings === outings && found.origin === origin ? found.first : undefined
}

async function isClosed(o: Outing, numbers: Record<string, string> | null): Promise<boolean> {
  const number = o.level === 'winter' && !o.sport && numbers?.[o.route_nr]
  if (!number) return false
  return fetchWinterStatus('winterhiking', number).then((s) => s.status === 'closed', () => false)
}
