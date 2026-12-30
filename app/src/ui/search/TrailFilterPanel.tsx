import { type ReactNode, useEffect, useMemo, useState } from 'react'
import type { TrailKind } from '../../data_providers/openstreetmap/api'
import { TRAIL_COLOR, trailFacts, trailTraits, type ListedTrail } from '../trails/trailText'
import { TRAIL_SORTS, sortTrails, type TrailSort } from './trailFilters'
import { PlaceResults } from './PlaceResults'
import { ResultsHead } from './ResultsHead'
import { ResultsSheet } from './ResultsSheet'
import { useResultsSheet } from './useResultsSheet'
import { RecentSearches } from './RecentSearches'
import { SearchBar } from './SearchBar'
import { SuggestChip, SuggestRow, type SuggestControls } from './SuggestChip'
import { resultKeys } from './resultKeys'
import type { ListAsked } from './FilterPanel'
import { useResultsOpen } from './useResultsOpen'
import { awayText, kmFrom, useSort } from './near'
import { travelText } from './travel'
import { addRecent } from '../../storage/recentSearches'
import { usePlaces } from './usePlaces'
import type { Place } from '../../data_providers/geoadmin/api'

type Props = {
  text: string // the search, shared with the hikes
  place: Place | null // the place picked: the list is the trails near it
  onPlace: (place: Place) => boolean // a place picked from the search: the map goes there; false: called off (an unsaved hike kept)
  panelOpen: boolean // a trail or another thing is open in a panel
  menu: ReactNode // the app menu (☰ Walter: About, Data and Settings), at the bar's left end; the lens at its right end shows the results
  onText: (text: string) => void
  chip: ReactNode // the filter chip (PresetChip)
  suggest?: SuggestControls // the good ski trails' chip, beside it
  results: ListedTrail[] | null // null while loading: all trails matching the filters
  listed: ListedTrail[] | null // what the list shows: `results`, or only those in the map view
  inViewOnly: boolean
  loadError: boolean
  total: number
  selectedId: string | null
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
  originName: string | null // start station, for labels
  kinds: TrailKind[] // the kinds the activity has (Cross-country skiing: the ski trails only)
  asked: ListAsked // the list closed from elsewhere (the good ski trails)
  onShown: (shown: boolean) => void // the list opened or closed
}

/** The ski trails' and sledge runs' search, filter chip and results list (an activity that lists trails, e.g.
 *  Cross-country skiing) */
export function TrailFilterPanel({ text, onText, place, onPlace, panelOpen, menu, chip, suggest, results, listed, inViewOnly, loadError, total, selectedId, onSelect, onHover, originName, kinds, asked, onShown }: Props) {
  const places = usePlaces(text)
  const { visible, setVisible, closeOnPhone } = useResultsOpen(panelOpen) // the results (a bottom sheet on a phone)
  const [heard, setHeard] = useState(asked.seq)
  if (asked.seq !== heard) {
    setHeard(asked.seq)
    setVisible(asked.open)
  }
  useEffect(() => onShown(visible), [visible, onShown])
  const [sort, setSort] = useSort<TrailSort>('name', place)
  const { snap, setSnap, unfold } = useResultsSheet(visible)
  const sorted = useMemo(() => {
    if (!listed || sort !== 'place') return listed && sort !== 'place' ? sortTrails(listed, sort) : []
    return place ? sortTrails(listed, 'name').map((t) => ({ t, km: kmFrom(place, [t.point]) })).sort((a, b) => a.km - b.km).map(({ t }) => t) : []
  }, [listed, sort, place])

  const both = kinds.length > 1
  const searchLabel = both ? 'Search ski trails and sledge runs' : kinds[0] === 'sledge' ? 'Search sledge runs' : 'Search ski trails'
  const title = `${both ? 'Trails' : kinds[0] === 'sledge' ? 'Sledge runs' : 'Ski trails'}${place ? ` near ${place.name}` : ''}`
  const count = loadError
    ? 'Could not load'
    : results
      ? inViewOnly && listed
        ? `${listed.length.toLocaleString('de-CH')}/${results.length.toLocaleString('de-CH')}`
        : `${results.length.toLocaleString('de-CH')}${place ? '' : ` of ${total.toLocaleString('de-CH')}`}`
      : '…'
  const pickPlace = (p: Place) => {
    if (!onPlace(p)) return
    addRecent({ kind: 'place', place: p })
    closeOnPhone('place')
  }

  return (
    <div className="sidebar" onKeyDown={(e) => resultKeys(e, visible, setVisible)}>
      <div className="search-row">
        <SearchBar menu={menu} label={searchLabel} text={text} place={place} onText={(words) => { onText(words); if (words) unfold() }} visible={visible} onVisible={setVisible} />
        <div className="search-chips">
          {chip}
          {suggest && <SuggestChip suggest={suggest} />}
        </div>
      </div>

      <ResultsSheet snap={snap} onSnap={setSnap} visible={visible} onClose={() => setVisible(false)} selectedId={selectedId} rows={sorted}>
        <section className="card results" aria-label="Results">
          {suggest && !text.trim() && !place && <SuggestRow suggest={suggest} />}
          {!text.trim() && !place && (
            <RecentSearches shows={(r) => r.kind !== 'hike' && r.kind !== 'ride'}
              onPick={(r) => {
                if (r.kind === 'place') return pickPlace(r.place)
                addRecent(r)
                if (r.kind === 'words') onText(r.text)
                if (r.kind !== 'trail') return
                onSelect(r.id)
                closeOnPhone('hike')
              }} />
          )}
          <PlaceResults text={text} places={places ?? []} onPick={pickPlace} />
          <ResultsHead title={title} count={count}
            sorts={[
              ...(place ? [{ id: 'place' as const, label: 'Nearest' }] : []),
              ...TRAIL_SORTS.filter((s) => s.id !== 'station_km' || !!originName).map((s) =>
                s.id === 'station_km' ? { ...s, label: `Distance from ${originName}`, short: `From ${originName}` } : s),
            ]}
            sort={sort} onSort={setSort} />
          {results?.length === 0 && <p className="muted empty">No trails match. Try widening a filter.</p>}
          {!!results?.length && listed?.length === 0 && <p className="muted empty">None in this part of the map. Zoom out or move the map.</p>}
          <ol key={place?.id} onMouseLeave={() => onHover(null)}>
            {sorted.map((t) => (
              <li key={t.id}>
                <button className={t.id === selectedId ? 'selected' : undefined}
                  onClick={() => {
                    onSelect(t.id)
                    addRecent({ kind: 'trail', id: t.id, name: t.name })
                    closeOnPhone('hike')
                  }}
                  onMouseEnter={() => onHover(t.id)} onFocus={() => onHover(t.id)}>
                  <span className="swatch" style={{ background: TRAIL_COLOR[t.kind] }} />
                  <span className="result-text">
                    <strong>{t.name}</strong>
                    <span className="muted">{trailFacts(t)}</span>
                    <span className="muted">{trailTraits(t)}{place ? ` · ${awayText(kmFrom(place, [t.point]), place)}` : t.station_km !== null && ` · ${travelText(t.station_km)}`}{t.wind && ` · gusts ${t.wind.gust} km/h`}</span>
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
