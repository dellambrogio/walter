// What's planned, as a picture at the top of Plan's overview: the card's own (suggest/HikeMap.tsx), in 3D or flat

import { useMemo, useRef, useState } from 'react'
import { useWide } from '../shared/useWide'
import { able3d } from '../suggest/able3d'
import { HikeMap } from '../suggest/HikeMap'
import { use3d } from '../suggest/use3d'
import { wayOuting, type PlannedWay } from '../../selection/plannedWay'

const KEY = 'walter.mobile.planFlat'
const readFlat = () => {
  try { return localStorage.getItem(KEY) === '1' } catch { return false }
}

export function WayPicture({ way }: { way: PlannedWay }) {
  const box = useRef<HTMLDivElement>(null)
  const { outing, rough } = useMemo(() => wayOuting(way), [way])
  const [flat, setFlat] = useState(readFlat)
  const { view, waiting } = use3d(box, outing, rough, !flat)
  const may = able3d(useWide()) || !!view
  const turn = () => {
    setFlat(!flat)
    try { localStorage.setItem(KEY, flat ? '0' : '1') } catch { /* not kept */ }
  }
  return (
    <div ref={box} className="m-way-picture">
      <HikeMap hike={outing} way={rough} pieces={outing.drawn?.pieces} view={flat ? undefined : view} waiting={!flat && waiting} />
      {may && <button type="button" className="m-second" aria-label="Show it in 3D" title={flat ? 'Show it in 3D' : 'Show it flat'} aria-pressed={!flat} onClick={turn}>3D</button>}
    </div>
  )
}
