// What's planned, as a picture at the top of Plan's overview: the card's own (suggest/HikeMap.tsx), in 3D or flat

import { useMemo, useRef, useState } from 'react'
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
  const { view, waiting } = use3d(box, outing, rough)
  const look = flat ? 'Show in 3D' : 'Show in 2D'
  const turn = () => {
    setFlat(!flat)
    try { localStorage.setItem(KEY, flat ? '0' : '1') } catch { /* not kept */ }
  }
  return (
    <div ref={box} className="m-way-picture">
      <HikeMap hike={outing} way={rough} pieces={outing.drawn?.pieces} view={view} flat={flat} waiting={!flat && waiting} />
      {/* as on the lists' cards (suggest/ListedCard.tsx): once there are two to change between */}
      {view && <button type="button" className="hike-look" aria-label={look} title={look} onClick={turn}>{flat ? '3D' : '2D'}</button>}
    </div>
  )
}
