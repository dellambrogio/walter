// Plan's suggested hikes: a few to choose from (whereTo.ts), whatever the day, in the list of Hikes (OutingList.tsx)

import { useEffect, useMemo, useState } from 'react'
import type { StageSummary } from '../../data_providers/swissmobility/api'
import type { RideKind, TrailKind } from '../../data_providers/openstreetmap/api'
import type { ListedTrail } from '../trails/trailText'
import { fetchPanoramas } from '../search/usePanoramas'
import { WhereOutline } from '../mobile/WhereMap'
import { useAsCards } from './asCards'
import { OutingList } from './OutingList'
import { suggestWords, type Outing, type Suggests } from './outing'
import { useOutings } from './useOutings'
import { whereTo } from './whereTo'

const COUNT = 3

export type SuggestCardsProps = {
  suggests: Suggests // what the activity has to suggest
  hikes: StageSummary[] | null // those of the activity and the filters; null while loading
  trails: ListedTrail[] | null // likewise
  trailKinds: TrailKind[] // the kinds the activity has
  rideKinds: RideKind[] // the routes on the map
  rideIds: ReadonlySet<string> | null // those the filters keep
  origin: { name: string; lon: number; lat: number } | null // the start station
  favourites: ReadonlySet<string>
  planned: string | null // the one in the plan, by its id
  onSelect: (picked: Outing) => void
  onHover: (id: string | null) => void
}

export function SuggestCards({ suggests, hikes, trails, trailKinds, rideKinds, rideIds, origin, favourites, planned, onSelect, onHover }: SuggestCardsProps) {
  const { outings, ways, failed } = useOutings({ suggests, hikes, trails, rideKinds, rideIds, weather: null, origin })
  const [views, setViews] = useState<Record<string, number> | null | undefined>(suggests === 'hikes' ? undefined : null) // undefined: not loaded yet, so that the cards don't change places; null: none
  useEffect(() => {
    if (suggests !== 'hikes') return
    let live = true
    fetchPanoramas().then((found) => live && setViews(found), () => live && setViews(null))
    return () => { live = false }
  }, [suggests])
  const [month] = useState(() => new Date().getMonth() + 1)
  useEffect(() => () => onHover(null), [onHover])
  const picked = useMemo(() => outings && views !== undefined ? whereTo(outings, { planned, favourites, views, month, count: COUNT }) : null, [outings, planned, favourites, views, month])
  const asCards = useAsCards('plan')
  const { many, one } = suggestWords(suggests, trailKinds)
  return (
    <>
      <WhereOutline />
      {failed ? (
        <p className="muted">The {many} couldn’t be loaded. Try again later, or explore the map.</p>
      ) : !picked ? (
        <ol className={asCards ? 'm-list-cards' : 'm-list-cards suggest-rows'} aria-label={`Looking for good ${many}`} aria-busy="true">
          {Array.from({ length: COUNT }, (_, i) => <li key={i} className="suggest-empty" />)}
        </ol>
      ) : picked.length ? (
        <OutingList page="plan" outings={picked} ways={ways} from={origin?.name ?? null} onSelect={onSelect} onHover={onHover}
          lines={(s) => (
            <>
              {s.traits && <span className="muted">{s.traits}</span>}
              {favourites.has(s.id) && <span className="muted">One of your favourites</span>}
            </>
          )} />
      ) : (
        <p className="muted">No {one} of 1 to 6 hours to suggest. Try widening a filter, or explore the map.</p>
      )}
    </>
  )
}
