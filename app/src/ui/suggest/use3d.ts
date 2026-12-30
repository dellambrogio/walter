// The cards' pictures in 3D (view3d.ts), as they get ready; none where the visitor saves data or 3D doesn't work: the flat maps stay

import { useEffect, useState } from 'react'
import type { WaysFile } from '../../data_providers/ways'
import type { Outing } from './outing'

const made = new Map<string, string>() // kept for this visit: the panel comes back after each hike looked at

const savesData = () => !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData

const keyOf = (id: string, size: readonly [number, number]) => `${id} ${size[0]}`
const NONE: ReadonlySet<string> = new Set()

/** views: the pictures there are; waiting: the hikes whose picture is still being made */
export function use3d(hikes: Outing[] | null, ways: WaysFile | null, size: readonly [number, number]): { views: ReadonlyMap<string, string>; waiting: ReadonlySet<string> } {
  const [ended, setEnded] = useState<{ of: Outing[]; ids: ReadonlySet<string> } | null>(null) // made or given up
  useEffect(() => {
    if (!hikes || !ways || savesData()) return
    const left = hikes.filter((s) => !made.has(keyOf(s.id, size)))
    if (!left.length) return
    const controller = new AbortController()
    const end = (ids: string[]) => !controller.signal.aborted && setEnded((e) => ({ of: hikes, ids: new Set([...(e?.of === hikes ? e.ids : []), ...ids]) }))
    import('./view3d')
      .then(({ picture3d }) => picture3d(left, ways.stages, size, (id, url) => { if (url) made.set(keyOf(id, size), url); end([id]) }, controller.signal))
      .catch((e: Error) => e.name !== 'AbortError' && console.warn(e))
      .finally(() => end(left.map((s) => s.id))) // no spinner left turning where 3D fails
    return () => controller.abort()
  }, [hikes, ways, size])
  const views = new Map((hikes ?? []).flatMap((s): [string, string][] => { const url = made.get(keyOf(s.id, size)); return url ? [[s.id, url]] : [] }))
  if (!hikes || !ways || savesData()) return { views, waiting: NONE }
  const over = ended?.of === hikes ? ended.ids : NONE
  return { views, waiting: new Set(hikes.map((s) => s.id).filter((id) => !views.has(id) && !over.has(id))) }
}
