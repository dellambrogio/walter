// A hike, ride or ski trail as a card: its row (OutingRow.tsx) with a map of it on top. In a list shown as cards (OutingList.tsx)

import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react'
import type { StageWay } from '../../data_providers/ways'
import { HikeMap } from './HikeMap'
import type { Outing } from './outing'
import { use3d } from './use3d'
import { usePieces } from './useOutings'

type Props = {
  hike: Outing
  way: StageWay | undefined
  children: ReactNode // its row
  press: ComponentProps<'button'> // what a press and a hover do
}

/** Its own line is asked for only once it's near the screen: the list is long */
export function ListedCard({ hike, way, children, press }: Props) {
  const item = useRef<HTMLLIElement>(null)
  const [near, setNear] = useState<Outing[] | null>(null)
  useEffect(() => {
    if (!hike.sport || !item.current) return
    const watch = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return
      setNear([hike])
      watch.disconnect()
    }, { rootMargin: '300px' })
    watch.observe(item.current)
    return () => watch.disconnect()
  }, [hike])
  const pieces = usePieces(near)
  const { view, waiting } = use3d(item, hike, way)
  const [flat, setFlat] = useState(false)
  const look = flat ? 'Show in 3D' : 'Show in 2D'
  return (
    <li ref={item} className="m-card-item">
      <button type="button" className="m-mapped" {...press}>
        <HikeMap hike={hike} way={way} pieces={pieces.get(hike.id)} view={view} flat={flat} waiting={waiting} />
        <span className="m-hike">{children}</span>
      </button>
      {/* where the spinner was; beside the card's own button, as one can't be in the other */}
      {view && (
        <button type="button" className="hike-look" aria-label={look} title={look} onClick={() => setFlat(!flat)} onMouseEnter={press.onMouseEnter} onMouseLeave={press.onMouseLeave}>
          {flat ? '3D' : '2D'}
        </button>
      )}
    </li>
  )
}
