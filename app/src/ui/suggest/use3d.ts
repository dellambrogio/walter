// The cards' pictures in 3D (view3d.ts), as they get ready; none where the visitor saves data or 3D doesn't work: the flat maps stay

import { useEffect, useState } from 'react'
import type { StageSummary } from '../../data_providers/swissmobility/api'
import type { WaysFile } from '../../data_providers/ways'

const made = new Map<string, string>() // kept for this visit: the panel comes back after each hike looked at

const savesData = () => !!(navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData

export function use3d(hikes: StageSummary[] | null, ways: WaysFile | null, size: readonly [number, number]): ReadonlyMap<string, string> {
  const [, setCount] = useState(0)
  useEffect(() => {
    if (!hikes || !ways || savesData()) return
    const key = (id: string) => `${id} ${size[0]}`
    const left = hikes.filter((s) => !made.has(key(s.id)))
    if (!left.length) return
    const controller = new AbortController()
    import('./view3d')
      .then(({ picture3d }) => picture3d(left, ways.stages, size, (id, url) => { made.set(key(id), url); setCount(made.size) }, controller.signal))
      .catch((e: Error) => e.name !== 'AbortError' && console.warn(e))
    return () => controller.abort()
  }, [hikes, ways, size])
  return new Map((hikes ?? []).flatMap((s): [string, string][] => { const url = made.get(`${s.id} ${size[0]}`); return url ? [[s.id, url]] : [] }))
}
