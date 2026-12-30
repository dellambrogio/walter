import { type MouseEvent, type ReactNode, useCallback, useEffect, useMemo, useState } from 'react'
import { formatHours } from '../shared/format'
import type { StageSummary } from '../../data_providers/swissmobility/api'
import type { Weather } from '../../data_providers/meteoswiss/api'
import { isConnector, type Filters } from './filters'
import { levelColor, levelLabel, WINTER } from '../shared/levels'
import { dayFor } from '../../data_providers/meteoswiss/weather'
import type { ListedMyHike } from '../app/useStageList'
import { MY_HIKES_COLOR } from '../../layers/myHikes'
import { CheckIcon } from '../shared/CheckIcon'
import { StarIcon } from '../shared/StarIcon'
import { groupByCanton, type GroupBy } from './cantons'
import { PlaceResults } from './PlaceResults'
import { ResultsHead } from './ResultsHead'
import { ResultsSheet } from './ResultsSheet'
import { useResultsSheet } from './useResultsSheet'
import { RecentSearches } from './RecentSearches'
import { SearchBar } from './SearchBar'
import { SuggestChip, SuggestRow, type SuggestControls } from './SuggestChip'
import { resultKeys } from './resultKeys'
import { useResultsOpen } from './useResultsOpen'
import { awayText, kmFrom, useSort } from './near'
import { travelText } from './travel'
import { CHECKED } from '../route/dayCheck'
import { compareFit, dayLine } from './bestForDay'
import { useDayFits } from './useDayFits'
import { usePanoramas } from './usePanoramas'
import { todayIso } from '../shared/dates'
import { addRecent } from '../../storage/recentSearches'
import { usePlaces } from './usePlaces'
import type { Place } from '../../data_providers/geoadmin/api'

type Sort = 'best' | 'panorama' | 'km' | 'time_h' | 'ascent' | 'station_km' | 'name'
const SORTS: { id: Sort; label: string; short?: string }[] = [
  { id: 'best', label: 'Best for this day', short: 'Best' },
  { id: 'panorama', label: 'Panorama' },
  { id: 'km', label: 'Length' },
  { id: 'time_h', label: 'Time' },
  { id: 'ascent', label: 'Ascent' },
  { id: 'station_km', label: 'Distance from station' },
  { id: 'name', label: 'Name' },
]

/** seq: counts up each time */
export type ListAsked = { seq: number; open: boolean }

type Props = {
  filters: Filters
  chip: ReactNode // the filter chip (PresetChip); shown only where hikes are listed
  suggest?: SuggestControls // the good hikes' chip, beside it; none where there's nothing to suggest
  results: StageSummary[] | null // null while loading: all stages matching the filters
  listed: StageSummary[] | null // what the list shows: `results`, or only those in the map view
  inViewOnly: boolean
  loadError: boolean
  total: number
  selectedId: string | null
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
  originName: string | null // start station, for labels
  weather: Weather | null // null while loading or if MeteoSwiss is unreachable
  myHikes: ListedMyHike[] // those matching the search and filters, listed first (round a place, by distance as the rest)
  onOpenMyHike: (id: number) => void
  favourites: ReadonlySet<string> // the starred stages
  done: ReadonlySet<string> // those marked as done
  lists: boolean // the activity lists hikes (a level, or My Hikes): without, no filters, and the list says why it's empty
  place: Place | null // the place picked: the list is the hikes near it
  onText: (text: string) => void // the search typed or cleared
  onPlace: (place: Place) => boolean // a place picked from the search: the map goes there; false: called off (an unsaved hike kept)
  panelOpen: boolean // a hike or another thing is open in a panel
  asked: ListAsked // the list opened or closed from elsewhere (the good hikes)
  onShown?: (shown: boolean) => void // the list opened or closed
  menu: ReactNode // the app menu (☰ Walter: About, Data and Settings), at the bar's left end; the lens at its right end shows the results
}

export function FilterPanel({ filters, chip, suggest, results, listed, inViewOnly, loadError, total, selectedId, onSelect, onHover, originName, weather, myHikes, onOpenMyHike, favourites, done, lists, place, onText, onPlace, panelOpen, asked, onShown, menu }: Props) {
  const places = usePlaces(filters.text)
  const { visible, setVisible, closeOnPhone } = useResultsOpen(panelOpen) // the results (a bottom sheet on a phone)
  const [heard, setHeard] = useState(asked.seq)
  if (asked.seq !== heard) {
    setHeard(asked.seq)
    setVisible(asked.open)
  }
  useEffect(() => onShown?.(visible), [visible, onShown])
  const { snap, setSnap, unfold } = useResultsSheet(visible)
  const [sort, setSort] = useSort<Sort>('best', place)
  const [opened, setOpened] = useState(visible) // the results, once: what the sort Best for this day needs is loaded then, not at the start
  if (visible && !opened) setOpened(true)
  const best = sort === 'best' && opened
  const [groupBy, setGroupBy] = useState<GroupBy>('none')
  const day = filters.wxDay || todayIso()
  const panoramas = usePanoramas(visible)
  const awayKm = useCallback((s: StageSummary) => (place ? kmFrom(place, s.ends) : s.station_km), [place])
  const { fits, tests: dayTests } = useDayFits(best, listed, { weather, day, awayKm })
  // Snow is no matter on winter trails
  const missing = (best && listed?.length && dayTests.missing?.filter((m) => m !== 'snow' || listed.some((s) => !WINTER.includes(s.level)))) || []
  const sorted = useMemo(() => {
    if (!listed) return []
    const byName = (a: StageSummary, b: StageSummary) =>
      a.route_name.localeCompare(b.route_name, 'de') || a.nr - b.nr
    if (fits) return listed.map((s) => ({ s, fit: fits.get(s.id)! })).sort((a, b) => compareFit(a, b) || byName(a.s, b.s)).map(({ s }) => s)
    const value = (s: StageSummary) => (sort === 'name' || sort === 'place' || sort === 'best' ? 0 : sort === 'panorama' ? -(panoramas?.[s.id] ?? -1) : (s[sort] ?? Infinity))
    if (place && sort === 'place') return [...listed].map((s) => ({ s, km: kmFrom(place, s.ends) })).sort((a, b) => a.km - b.km || byName(a.s, b.s)).map(({ s }) => s)
    return [...listed].sort((a, b) => (sort === 'name' ? 0 : Number(isConnector(a)) - Number(isConnector(b))) || value(a) - value(b) || byName(a, b))
  }, [listed, sort, place, fits, panoramas])

  const hasStation = !!results?.some((s) => s.station_km !== null)
  const hasCanton = !!results?.some((s) => s.canton !== null) // none in a bundle from before the cantons
  const groups = useMemo(() => (groupBy === 'canton' && hasCanton ? groupByCanton(sorted) : null), [groupBy, hasCanton, sorted])
  const wxDay = weather?.dates.includes(filters.wxDay) ? filters.wxDay : null
  const title = place ? `Hikes near ${place.name}` : 'Hikes'
  const count = loadError
    ? 'Could not load'
    : results
      ? inViewOnly && listed
        ? `${listed.length.toLocaleString('de-CH')}/${results.length.toLocaleString('de-CH')}`
        : `${results.length.toLocaleString('de-CH')}${place ? '' : ` of ${total.toLocaleString('de-CH')}`}`
      : '…'

  const item = (s: StageSummary) => {
    const line = dayLine(wxDay ? dayFor(weather, s.id, wxDay) : undefined, fits?.get(s.id))
    return (
    <li key={s.id}>
      <button
        className={s.id === selectedId ? 'selected' : undefined}
        onClick={() => {
          onSelect(s.id)
          addRecent({ kind: 'hike', id: s.id, name: s.nr > 0 ? `${s.route_name} · ${s.nr}` : s.route_name, detail: `${s.from_name} → ${s.to_name}`, level: s.level })
          closeOnPhone('hike') // so the hike shows
        }}
        onMouseEnter={() => onHover(s.id)}
        onFocus={() => onHover(s.id)}
      >
        <span className="swatch" style={{ background: levelColor(s.level) }} />
        <span className="result-text">
          <strong>
            {favourites.has(s.id) && (
              <span className="result-star" title="Favourite">
                <StarIcon filled size={13} />
              </span>
            )}
            {done.has(s.id) && (
              <span className="result-star" title="Hiked">
                <CheckIcon filled size={13} />
              </span>
            )}
            {s.route_name}
            {s.nr > 0 && <span className="muted"> · {s.nr}</span>}
          </strong>
          <span>
            {s.from_name} → {s.to_name}
          </span>
          <span className="muted result-facts">
            {/* in words, not by the dot alone: they need other equipment */}
            {WINTER.includes(s.level) && `${levelLabel(s.level)} · `}
            {s.km} km · {formatHours(s.time_h)} · ↑{s.ascent.toLocaleString('de-CH')} m
            {place ? ` · ${awayText(kmFrom(place, s.ends), place)}` : s.station_km !== null && ` · ${travelText(s.station_km)}`}
          </span>
          {sort === 'panorama' && panoramas?.[s.id] !== undefined && <span className="muted">Panorama {panoramas[s.id]} of 100</span>}
          {line && <span className="muted result-facts">{line}</span>}
        </span>
      </button>
    </li>
    )
  }

  const myItem = (h: ListedMyHike) => (
    <li key={`my-${h.id}`}>
      <button
        onClick={() => {
          onOpenMyHike(h.id)
          closeOnPhone('hike')
        }}
      >
        <span className="swatch" style={{ background: MY_HIKES_COLOR }} />
        <span className="result-text">
          <strong>
            {h.done && (
              <span className="result-star" title="Hiked">
                <CheckIcon filled size={13} />
              </span>
            )}
            {h.name}
          </strong>
          <span className="muted">
            My Hikes · {h.km.toFixed(1)} km · {formatHours(h.time_h)} · ↑{h.ascent.toLocaleString('de-CH')} m{place && ` · ${awayText(kmFrom(place, h.ends), place)}`}
          </span>
        </span>
      </button>
    </li>
  )
  // Round a place the visitor's own hikes are among the others, by distance; else they come first
  const mixed = place && sort === 'place' && myHikes.length && !groups
    ? [...myHikes.map((h) => ({ km: kmFrom(place, h.ends), item: myItem(h) })), ...sorted.map((s) => ({ km: kmFrom(place, s.ends), item: item(s) }))].sort((a, b) => a.km - b.km)
    : null
  const pickPlace = (p: Place) => {
    if (!onPlace(p)) return
    addRecent({ kind: 'place', place: p })
    closeOnPhone('place')
  }

  return (
    <div className="sidebar" onKeyDown={(e) => resultKeys(e, visible, setVisible)}>
      <div className="search-row">
        <SearchBar menu={menu} label="Search hikes and places" text={filters.text} place={place} onText={(words) => { onText(words); if (words) unfold() }} visible={visible} onVisible={setVisible} />
        <div className="search-chips">
          {lists && chip}
          {suggest && <SuggestChip suggest={suggest} />}
        </div>
      </div>

      <ResultsSheet snap={snap} onSnap={setSnap} visible={visible} onClose={() => setVisible(false)} selectedId={selectedId} rows={sorted}>
      <section className="card results" aria-label="Results" onMouseDown={keepSearchFocus}>
            {suggest && !filters.text.trim() && !place && <SuggestRow suggest={suggest} />}
            {!filters.text.trim() && !place && (
              <RecentSearches shows={(r) => r.kind === 'place' || (lists && (r.kind === 'words' || (r.kind === 'hike' && filters.levels.includes(r.level))))}
                onPick={(r) => {
                  if (r.kind === 'place') return pickPlace(r.place)
                  addRecent(r)
                  if (r.kind === 'words') onText(r.text)
                  if (r.kind !== 'hike') return
                  onSelect(r.id)
                  closeOnPhone('hike')
                }} />
            )}
            <PlaceResults text={filters.text} places={places ?? []} onPick={pickPlace} />
            {!lists && <p className="muted empty">This activity lists no hikes: its routes are on the map. Hiking and Winter hiking list theirs.</p>}
            {lists && (
              <ResultsHead title={title} count={count}
                countTitle={inViewOnly && listed && results ? `${listed.length} in the map area, of ${results.length} matching the filters` : undefined}
                sorts={[
                  ...(place ? [{ id: 'place' as const, label: 'Nearest' }] : []),
                  ...SORTS.filter((s) => (s.id !== 'station_km' || hasStation) && (s.id !== 'panorama' || panoramas)).map((s) =>
                    s.id === 'station_km' && originName ? { ...s, label: `Distance from ${originName}`, short: `From ${originName}` } : s),
                ]}
                sort={sort} onSort={setSort}
                grouped={hasCanton ? groupBy === 'canton' : undefined} onGrouped={(on) => setGroupBy(on ? 'canton' : 'none')} />
            )}
            {lists && results?.length === 0 && !myHikes.length && (
              <p className="muted empty">
                {filters.favourites && !favourites.size ? 'No favourites yet: open a hike and tap its star.' : 'No hikes match. Try widening a filter.'}
              </p>
            )}
            {lists && !!results?.length && listed?.length === 0 && (
              <p className="muted empty">None in this part of the map. Zoom out or move the map.</p>
            )}
            {lists && missing.length > 0 && <p className="muted empty">Not checked for this day: {missing.map((m) => CHECKED[m]).join(', ')}.</p>}
            <ol key={place?.id} onMouseLeave={() => onHover(null)}>{/* another place: from the top again */}
              {(groups || !mixed) && myHikes.map(myItem)}
              {groups
                ? groups.map((g) => (
                    <li key={`group-${g.key}`} className="result-group">
                      <h3>
                        {g.name} <span className="muted">{g.stages.length.toLocaleString('de-CH')}</span>
                      </h3>
                      <ol>{g.stages.map(item)}</ol>
                    </li>
                  ))
                : mixed ? mixed.map((r) => r.item) : sorted.map(item)}
            </ol>
      </section>
      </ResultsSheet>
    </div>
  )
}

/** A press on a result while the search box has the focus keeps it there: on a phone the blur would take the
 *  keyboard away and the results sheet down with it before the finger lifts, so the click landed on the map
 *  instead of the result. The result's click then closes the list and the keyboard itself (closeOnPhone). */
function keepSearchFocus(e: MouseEvent<HTMLElement>) {
  const typing = document.activeElement instanceof HTMLInputElement && document.activeElement.classList.contains('search')
  if (typing && (e.target as Element).closest('button')) e.preventDefault()
}
