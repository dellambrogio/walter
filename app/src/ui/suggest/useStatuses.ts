// Whether the trails suggested are open: a winter trail's status today, asked of schweizmobil.ch

import { useEffect, useState } from 'react'
import { fetchWinterStatus, type TrailStatus } from '../../data_providers/schweizmobil/api'
import type { StageSummary } from '../../data_providers/swissmobility/api'
import { WINTER } from '../shared/levels'

/** ms to wait for the answers: one that isn't there by then isn't known */
const WAIT_MS = 5000

/** By the hikes' ids, all at once; null while asking. numbers: the winter trails', by route (a cantonal one has none, and no status) */
export function useStatuses(hikes: StageSummary[] | null, numbers: Record<string, string> | null): Map<string, TrailStatus> | null {
  const [asked, setAsked] = useState<{ hikes: StageSummary[]; found: Map<string, TrailStatus> } | null>(null)
  useEffect(() => {
    if (!hikes) return
    const winter = hikes.filter((s) => WINTER.includes(s.level))
    if (winter.length && !numbers) return
    const controller = new AbortController()
    const found = new Map<string, TrailStatus>()
    const done = () => !controller.signal.aborted && setAsked({ hikes, found: new Map(found) })
    const timer = setTimeout(done, WAIT_MS)
    Promise.all(
      winter.map(async (s) => {
        const number = numbers?.[s.route_nr]
        if (!number) return
        try {
          found.set(s.id, (await fetchWinterStatus(s.level === 'snowshoe' ? 'snowshoe' : 'winterhiking', number, controller.signal)).status)
        } catch {
          // not reachable: not known
        }
      }),
    ).then(() => {
      clearTimeout(timer)
      done()
    })
    return () => {
      controller.abort()
      clearTimeout(timer)
    }
  }, [hikes, numbers])
  return asked && asked.hikes === hikes ? asked.found : null
}
