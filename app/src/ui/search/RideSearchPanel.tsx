import { type ReactNode, useEffect, useMemo, useState } from 'react'
import type { Place } from '../../data_providers/geoadmin/api'
import type { RideKind } from '../../data_providers/openstreetmap/api'
import { addRecent } from '../../storage/recentSearches'
import { rideColor, rideLabel, rideOf } from '../rides/rideText'
import { formatHours } from '../shared/format'
import type { ListAsked } from './FilterPanel'
import { awayText, kmFrom, useSort } from './near'
import { PlaceResults } from './PlaceResults'
import { RecentSearches } from './RecentSearches'
import { resultKeys } from './resultKeys'
import { ResultsHead } from './ResultsHead'
import { ResultsSheet } from './ResultsSheet'
import { RIDE_SORTS, sortRides, type ListedRide, type RideSort } from './rideList'
import { SearchBar } from './SearchBar'
import { SuggestChip, SuggestRow, type SuggestControls } from './SuggestChip'
import { travelText } from './travel'
import { usePlaces } from './usePlaces'
import { useResultsOpen } from './useResultsOpen'
import { useResultsSheet } from './useResultsSheet'

type Props = {
  text: string // the search, shared with the hikes
  onText: (text: string) => void
  place: Place | null // the place picked: the list is the rides near it
  onPlace: (place: Place) => boolean // a place picked from the search: the map goes there; false: called off
  panelOpen: boolean // a route or another thing is open in a panel
  menu: ReactNode // the app menu
  chip: ReactNode // the filter chip (PresetChip)
  suggest?: SuggestControls // the good rides' chip
  all: ListedRide[] | null // null while loading
  results: ListedRide[] | null // all matching the filters and the words
  listed: ListedRide[] | null // what the list shows: `results`, or only those in the map view
  inViewOnly: boolean
  failed: boolean // they can't be loaded
  kinds: RideKind[] // those on the map, or all the activity's with none on
  originName: string | null // the start station
  selectedId: string | null
  onSelect: (id: string, bbox?: ListedRide['bbox']) => void // bbox: none for a recent one not in the bundle any more
  asked: ListAsked // the list closed from elsewhere (the good rides)
  onShown: (shown: boolean) => void // the list opened or closed
}

/** The cycling, mountain bike and skating routes' search and results list (an activity that has them and no hikes or
 *  trails, e.g. Cycling) */
export function RideSearchPanel({ text, onText, place, onPlace, panelOpen, menu, chip, suggest, all, results, listed, inViewOnly, failed, kinds, originName, selectedId, onSelect, asked, onShown }: Props) {
  const places = usePlaces(text)
  const { visible, setVisible, closeOnPhone } = useResultsOpen(panelOpen)
  const [heard, setHeard] = useState(asked.seq)
  if (asked.seq !== heard) {
    setHeard(asked.seq)
    setVisible(asked.open)
  }
  useEffect(() => onShown(visible), [visible, onShown])
  const [sort, setSort] = useSort<RideSort>('route', place)
  const { snap, setSnap, unfold } = useResultsSheet(visible)

  const sorted = useMemo(() => {
    if (!listed || sort !== 'place') return listed && sort !== 'place' ? sortRides(listed, sort) : []
    return place ? listed.map((r) => ({ r, km: kmFrom(place, r.ends) })).sort((a, b) => a.km - b.km).map(({ r }) => r) : []
  }, [listed, sort, place])

  const n = (rides: unknown[]) => rides.length.toLocaleString('de-CH')
  const count = failed ? 'Could not load' : results && listed && all ? (inViewOnly ? `${n(listed)}/${n(results)}` : `${n(results)}${place ? '' : ` of ${n(all)}`}`) : '…'
  const pickPlace = (p: Place) => {
    if (!onPlace(p)) return
    addRecent({ kind: 'place', place: p })
    closeOnPhone('place')
  }

  return (
    <div className="sidebar" onKeyDown={(e) => resultKeys(e, visible, setVisible)}>
      <div className="search-row">
        <SearchBar menu={menu} label="Search routes and places" text={text} place={place} onText={(words) => { onText(words); if (words) unfold() }} visible={visible} onVisible={setVisible} />
        <div className="search-chips">
          {chip}
          {suggest && <SuggestChip suggest={suggest} />}
        </div>
      </div>

      <ResultsSheet snap={snap} onSnap={setSnap} visible={visible} onClose={() => setVisible(false)} selectedId={selectedId} rows={sorted}>
        <section className="card results" aria-label="Results">
          {suggest && !text.trim() && !place && <SuggestRow suggest={suggest} />}
          {!text.trim() && !place && (
            <RecentSearches shows={(r) => r.kind === 'place' || r.kind === 'words' || (r.kind === 'ride' && kinds.some((k) => k === rideOf(r.id)?.kind))}
              onPick={(r) => {
                if (r.kind === 'place') return pickPlace(r.place)
                addRecent(r)
                if (r.kind === 'words') onText(r.text)
                if (r.kind !== 'ride') return
                onSelect(r.id, all?.find((ride) => ride.id === r.id)?.bbox)
                closeOnPhone('hike')
              }} />
          )}
          <PlaceResults text={text} places={places ?? []} onPick={pickPlace} />
          <ResultsHead title={`Routes${place ? ` near ${place.name}` : ''}`} count={count}
            sorts={[
              ...(place ? [{ id: 'place' as const, label: 'Nearest' }] : []),
              ...RIDE_SORTS.filter((s) => s.id !== 'station_km' || !!originName).map((s) =>
                s.id === 'station_km' ? { ...s, label: `Distance from ${originName}`, short: `From ${originName}` } : s),
            ]}
            sort={sort} onSort={setSort} />
          {results?.length === 0 && <p className="muted empty">No routes match. Try fewer words, or widening a filter.</p>}
          {!!results?.length && listed?.length === 0 && <p className="muted empty">None in this part of the map. Zoom out or move the map.</p>}
          <ol key={place?.id}>
            {sorted.map((r) => (
              <li key={r.id}>
                <button className={r.id === selectedId ? 'selected' : undefined}
                  onClick={() => {
                    onSelect(r.id, r.bbox)
                    addRecent({ kind: 'ride', id: r.id, name: rideOf(r.id)!.stage === null ? r.route_name : `${r.route_name}, stage ${r.nr}` })
                    closeOnPhone('hike')
                  }}>
                  <span className="swatch" style={{ background: rideColor(r.sport) }} />
                  <span className="result-text">
                    <strong>
                      {r.route_name}
                      {!r.whole && rideOf(r.id)!.stage !== null && <span className="muted"> · {r.nr}</span>}
                    </strong>
                    <span>{r.from_name} → {r.to_name}</span>
                    <span className="muted result-facts">
                      {rideLabel(r.sport)} {r.route_nr} · {r.whole ? `whole route, ${r.whole} ${r.whole === 1 ? 'stage' : 'stages'}` : `${r.km} km · ~${formatHours(r.time_h)} · ↑${r.ascent.toLocaleString('de-CH')} m`}
                      {place ? ` · ${awayText(kmFrom(place, r.ends), place)}` : r.station_km !== null && ` · ${travelText(r.station_km)}`}
                      {r.closed && ' · closure on the way'}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      </ResultsSheet>
    </div>
  )
}
