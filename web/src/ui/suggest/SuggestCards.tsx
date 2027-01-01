// Plan's hikes in Where: the selected one first, then a few to choose from (whereTo.ts), whatever the day, in the list of Hikes (OutingList.tsx)

import { useEffect, useMemo, useState } from 'react'
import type { StageSummary } from '../../data_providers/swissmobility/api'
import type { PlannedWay } from '../../selection/plannedWay'
import type { RideKind, TrailKind } from '../../data_providers/openstreetmap/api'
import type { ListedTrail } from '../trails/trailText'
import { fetchPanoramas } from '../search/usePanoramas'
import { WhereOutline } from '../mobile/WhereMap'
import { useAsCards } from './asCards'
import { OutingList } from './OutingList'
import { selectedOuting } from './selectedOuting'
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
  all: StageSummary[] | null // the hikes, also those the filters leave out: the selected one may be
  selected: PlannedWay | null // Plan's
  onSelected: () => void // it's tapped: on with its plan
  onSelect: (picked: Outing) => void
  onHover: (id: string | null) => void
}

export function SuggestCards({ suggests, hikes, trails, trailKinds, rideKinds, rideIds, origin, favourites, all, selected, onSelected, onSelect, onHover }: SuggestCardsProps) {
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
  const planned = selected?.id ?? null
  const picked = useMemo(() => outings && views !== undefined ? whereTo(outings, { planned, favourites, views, month, count: COUNT }) : null, [outings, planned, favourites, views, month])
  const first = useMemo(() => selected && selectedOuting(selected, [...(all ?? []), ...(outings ?? [])]), [selected, all, outings])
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
      ) : picked.length || first ? (
        <OutingList page="plan" outings={first ? [first, ...picked] : picked} ways={ways} from={origin?.name ?? null}
          planned={first?.id} bare={first?.id} onSelect={(s) => (s === first ? onSelected() : onSelect(s))} onHover={onHover}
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
