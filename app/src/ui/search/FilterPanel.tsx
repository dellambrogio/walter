import { type MouseEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { SheetHead } from '../shared/Sheet'
import { sheetClass, useSheet } from '../shared/useSheet'
import { useScrollFade } from '../shared/useScrollFade'
import { formatHours } from '../shared/format'
import type { Grade, StageSummary } from '../../data_providers/swissmobility/api'
import type { Weather } from '../../data_providers/meteoswiss/api'
import { BOUNDS, DEFAULT_FILTERS, GRADES, rangeText, type Filters } from './filters'
import { levelColor } from '../shared/levels'
import { CONDITIONS, dayFor, summary, type Condition } from '../../data_providers/meteoswiss/weather'
import type { ListedMyHike } from '../app/useStageList'
import { MY_HIKES_COLOR } from '../../layers/myHikes'
import { CheckIcon } from '../shared/CheckIcon'
import { StarIcon } from '../shared/StarIcon'
import { ChipIcon, FiltersPill, GradeField, GroupIcon, RangeField, SortIcon } from './chips'
import { groupByCanton, type GroupBy } from './cantons'
import { PlaceResults } from './PlaceResults'
import { RecentSearches } from './RecentSearches'
import { SearchBar } from './SearchBar'
import { resultKeys } from './resultKeys'
import { useResultsOpen } from './useResultsOpen'
import { awayText, kmFrom, useSort } from './near'
import { addRecent } from '../../storage/recentSearches'
import { LoadingIndicator } from '../dock/LoadingIndicator'
import { usePlaces } from './usePlaces'
import type { Place } from '../../data_providers/geoadmin/api'

type Sort = 'km' | 'time_h' | 'ascent' | 'station_km' | 'travel_h' | 'name'
const SORTS: { id: Sort; label: string }[] = [
  { id: 'km', label: 'Length' },
  { id: 'time_h', label: 'Time' },
  { id: 'ascent', label: 'Ascent' },
  { id: 'station_km', label: 'Distance from station' },
  { id: 'travel_h', label: 'Travel (OV)' },
  { id: 'name', label: 'Name' },
]

type LayerState = 'off' | 'loading' | 'none' | 'ready'

type Props = {
  filters: Filters
  onChange: (filters: Filters) => void
  results: StageSummary[] | null // null while loading: all stages matching the filters
  listed: StageSummary[] | null // what the list shows: `results`, or only those in the map view
  inViewOnly: boolean
  onInViewOnly: (value: boolean) => void
  loadError: boolean
  total: number
  selectedId: string | null
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
  originName: string | null // start station, for labels
  weather: Weather | null // null while loading or if MeteoSwiss is unreachable
  // A layer's chips show only while the layer is on (Dry and Sunny: Weather; Above fog: Fog; Snow: Snow)
  weatherOn: boolean
  fog: LayerState // the Fog layer, and whether it has a forecast for the hiking day
  snow: LayerState // the Snow layer, and whether its model has the hiking day
  myHikes: ListedMyHike[] // those matching the search and filters, listed first (round a place, by distance as the rest)
  onOpenMyHike: (id: number) => void
  favourites: ReadonlySet<string> // the starred stages
  done: ReadonlySet<string> // those marked as done
  lists: boolean // the activity lists hikes (a level, or My Hikes): without, no filters, and the list says why it's empty
  place: Place | null // the place picked: the list is the hikes near it
  onText: (text: string) => void // the search typed or cleared
  onPlace: (place: Place) => boolean // a place picked from the search: the map goes there; false: called off (an unsaved hike kept)
  panelOpen: boolean // a hike or another thing is open in a panel
  menu: ReactNode // the app menu (☰ Walter: About, Data and Settings), at the bar's left end; the lens at its right end shows the results
}

export function FilterPanel({ filters, onChange, results, listed, inViewOnly, onInViewOnly, loadError, total, selectedId, onSelect, onHover, originName, weather, weatherOn, fog, snow, myHikes, onOpenMyHike, favourites, done, lists, place, onText, onPlace, panelOpen, menu }: Props) {
  const places = usePlaces(filters.text)
  const { visible, setVisible, closeOnPhone } = useResultsOpen(panelOpen) // the results (a bottom sheet on a phone)
  const [chip, setChip] = useState<ChipId | null>(null) // the filter whose popover is open
  const rowRef = useRef<HTMLDivElement>(null)
  useScrollFade(rowRef, lists && visible)
  // Phone: the results are a bottom sheet, opened at half the screen (ui/shared/Sheet.tsx)
  const [snap, setSnap] = useSheet(visible, 'half')
  useEffect(() => {
    if (!chip) return
    const onDown = (e: PointerEvent) => rowRef.current?.contains(e.target as Node) || setChip(null)
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setChip(null)
      e.stopImmediatePropagation()
    }
    document.addEventListener('pointerdown', onDown)
    window.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      window.removeEventListener('keydown', onKey, true)
    }
  }, [chip])
  const [sort, setSort] = useSort<Sort>('km', place)
  const [groupBy, setGroupBy] = useState<GroupBy>('none')
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => onChange({ ...filters, [key]: value })
  const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])

  const sorted = useMemo(() => {
    if (!listed) return []
    const byName = (a: StageSummary, b: StageSummary) =>
      a.route_name.localeCompare(b.route_name, 'de') || a.nr - b.nr
    const value = (s: StageSummary) => (sort === 'name' || sort === 'place' ? 0 : (s[sort] ?? Infinity))
    if (place && sort === 'place') return [...listed].map((s) => ({ s, km: kmFrom(place, s.ends) })).sort((a, b) => a.km - b.km || byName(a.s, b.s)).map(({ s }) => s)
    return [...listed].sort((a, b) => value(a) - value(b) || byName(a, b))
  }, [listed, sort, place])

  const hasStation = !!results?.some((s) => s.station_km !== null)
  const hasCanton = !!results?.some((s) => s.canton !== null) // none in a bundle from before the cantons
  const groups = useMemo(() => (groupBy === 'canton' && hasCanton ? groupByCanton(sorted) : null), [groupBy, hasCanton, sorted])
  const hasTravel = !!results?.some((s) => s.travel_h !== null)
  const wxDay = weather?.dates.includes(filters.wxDay) ? filters.wxDay : null
  const count = loadError
    ? 'Could not load hikes'
    : results
      ? inViewOnly && listed
        ? `${listed.length.toLocaleString('de-CH')}/${results.length.toLocaleString('de-CH')}`
        : `${results.length.toLocaleString('de-CH')} of ${total.toLocaleString('de-CH')} hikes`
      : '…'

  const chips = CHIPS.filter(
    (c) => (c.id !== 'station' || !!originName) && ((c.id !== 'travel' && c.id !== 'day') || hasTravel) && (c.id !== 'snow' || snow !== 'off'),
  )
  const activeCount =
    chips.filter((c) => c.value(filters)).length +
    (weatherOn && filters.weather.length > 0 ? 1 : 0) +
    (fog !== 'off' && filters.fog ? 1 : 0) +
    (filters.hideDone ? 1 : 0) +
    (filters.favourites ? 1 : 0) // a hidden chip (its layer is off) doesn't count
  // A layer's chips filter only while the layer is on; off, they're greyed out and say so
  const weatherTip = !wxDay ? 'Set a hiking day in the calendar first' : null
  const fogTip = { off: null, loading: 'Loading the fog forecast…', none: 'No fog forecast for the hiking day', ready: null }[fog]
  const snowTip = {
    off: null,
    loading: 'Loading the snow model…',
    none: filters.wxDay ? 'No snow model for the hiking day' : 'No snow model for today', // no day picked: today
    ready: null,
  }[snow]
  const active = activeCount > 0
  const clear = () => {
    const next = { ...filters, weather: DEFAULT_FILTERS.weather, fog: false, favourites: false, hideDone: false }
    for (const c of CHIPS) Object.assign(next, { [c.id]: DEFAULT_FILTERS[c.id] })
    onChange(next)
    setChip(null)
  }

  const item = (s: StageSummary) => (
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
              <span className="result-star" title="Done">
                <CheckIcon filled size={13} />
              </span>
            )}
            {s.route_name}
            {s.nr > 0 && <span className="muted"> · {s.nr}</span>}
          </strong>
          <span>
            {s.from_name} → {s.to_name}
          </span>
          <span className="muted">
            {s.km} km · {formatHours(s.time_h)} · ↑{s.ascent.toLocaleString('de-CH')} m
            {place ? ` · ${awayText(kmFrom(place, s.ends), place)}` : s.station_km !== null && ` · ${Math.round(s.station_km)} km away`}
          </span>
          <span className="muted">
            {s.travel_h !== null
              ? `OV ${formatHours(s.travel_h)} each way · day ${formatHours(s.day_h!)}`
              : hasTravel && 'No OV there and back'}
          </span>
          {wxDay && <WeatherLine day={dayFor(weather, s.id, wxDay)} />}
        </span>
      </button>
    </li>
  )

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
          <strong>{h.name}</strong>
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
      <SearchBar menu={menu} label="Search hikes and places" text={filters.text} place={place} onText={onText} visible={visible} onVisible={setVisible} />
      <LoadingIndicator />

      {/* The chips only while searching and filtering (the results open); closed, a pill says filters are set */}
      {lists && !visible && active && <FiltersPill count={activeCount} onOpen={() => setVisible(true)} onClear={clear} />}
      {lists && visible && <div className="filter-row" ref={rowRef} role="toolbar" aria-label="Filters">
        {/* the map area: a scope, not a filter; not counted in the pill, and Clear leaves it */}
        <button className="filter-chip" aria-pressed={inViewOnly} title="Only the hikes in the part of the map you see"
          onClick={() => onInViewOnly(!inViewOnly)}>
          <ChipIcon id="area" />
          Map area only
        </button>
        {chips.map((c) => {
          // The Snow chip filters only while the Snow layer has the hiking day
          const off = c.id === 'snow' ? snowTip : null
          // The distance from the start station names it: "Distance from Zürich HB", "≤ 30 km from Zürich HB"
          const from = c.id === 'station' && originName ? ` from ${originName}` : ''
          const value = off ? null : c.value(filters)
          const text = value ? `${value}${from}` : c.id === 'station' ? `Distance${from}` : c.label
          return (
            <div key={c.id} className="filter-chip-wrap">
              <button className="filter-chip" aria-pressed={!!value} aria-expanded={chip === c.id} disabled={!!off} title={off ?? undefined}
                onClick={() => setChip(chip === c.id ? null : c.id)}>
                <ChipIcon id={c.id} />
                {text} <span className="filter-chip-caret" aria-hidden="true">▾</span>
              </button>
              {chip === c.id && (
                <div className="filter-popover" role="dialog" aria-label={c.label}>
                  {c.id === 'km' && <RangeField label="Length" bounds={BOUNDS.km} value={filters.km} onChange={(v) => set('km', v)} format={(v) => `${v} km`} />}
                  {c.id === 'time' && <RangeField label="Hiking time" bounds={BOUNDS.time} value={filters.time} onChange={(v) => set('time', v)} format={formatHours} />}
                  {c.id === 'ascent' && (
                    <RangeField label="Ascent" bounds={BOUNDS.ascent} value={filters.ascent} onChange={(v) => set('ascent', v)} format={(v) => `${v.toLocaleString('de-CH')} m`} />
                  )}
                  {c.id === 'station' && (
                    <RangeField label={`Distance from ${originName ?? 'the start station'}`} bounds={BOUNDS.station} value={filters.station} onChange={(v) => set('station', v)} format={(v) => `${v} km`} />
                  )}
                  {c.id === 'travel' && <RangeField label="Public transport each way" bounds={BOUNDS.travel} value={filters.travel} onChange={(v) => set('travel', v)} format={formatHours} />}
                  {c.id === 'day' && <RangeField label="Whole day, door to door" bounds={BOUNDS.day} value={filters.day} onChange={(v) => set('day', v)} format={formatHours} />}
                  {c.id === 'snow' && (
                    <RangeField label={`Snow depth ${filters.wxDay ? 'on the hiking day' : 'today'} (MeteoSwiss model, the most at the ends and the middle)`} bounds={BOUNDS.snow}
                      value={filters.snow} onChange={(v) => set('snow', v)} format={cm} />
                  )}
                  {(c.id === 'fitness' || c.id === 'technique') && (
                    <GradeField label={c.label} value={filters[c.id]} onChange={(v) => set(c.id as 'fitness' | 'technique', v)} />
                  )}
                </div>
              )}
            </div>
          )
        })}
        {weatherOn && CONDITIONS.map((c) => (
          <button key={c.id} className="filter-chip" aria-pressed={!weatherTip && filters.weather.includes(c.id)} disabled={!!weatherTip}
            title={weatherTip ?? `${c.title} (on the hiking day)`}
            onClick={() => set('weather', toggle<Condition>(filters.weather, c.id))}>
            <ChipIcon id={c.id} />
            {c.label}
          </button>
        ))}
        {fog !== 'off' && <button className="filter-chip" aria-pressed={!fogTip && filters.fog} disabled={!!fogTip}
          title={fogTip ?? 'Above the sea of fog: the hike reaches above the fog top, or has no fog, and isn’t overcast (on the hiking day, MeteoSwiss)'}
          onClick={() => set('fog', !filters.fog)}>
          <ChipIcon id="fog" />
          Above fog
        </button>}
        <button className="filter-chip" aria-pressed={filters.favourites} title="Only the hikes you starred (in their panel)"
          onClick={() => set('favourites', !filters.favourites)}>
          <StarIcon filled={filters.favourites} size={14} />
          Favourites
        </button>
        {(done.size > 0 || filters.hideDone) && <button className="filter-chip" aria-pressed={filters.hideDone} title="Without the hikes you marked as done (in their panel)"
          onClick={() => set('hideDone', !filters.hideDone)}>
          <CheckIcon filled={filters.hideDone} size={14} />
          Hide done
        </button>}
        {active && (
          <button className="filter-clear" onClick={clear}>
            Clear
          </button>
        )}
      </div>}

      <div className={`sidebar-cards ${sheetClass(snap)}${visible ? ' shown' : ''}`} inert={!visible}>
        <SheetHead snap={snap} onSnap={setSnap} snaps={['half', 'full']} onDismiss={() => setVisible(false)} what="results" />
      <section className="card results" aria-label="Results" onMouseDown={keepSearchFocus}>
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
            {lists && <h3 className="place-results-head results-kind muted">{place ? `Hikes near ${place.name}` : 'Hikes'}</h3>}
            {lists && <div className="results-head">
              <label className="sort">
                <SortIcon />
                <select value={sort} onChange={(e) => setSort(e.target.value as Sort | 'place')} aria-label="Sort by">
                  {place && <option value="place">Nearest</option>}
                  {SORTS.filter((s) => (s.id !== 'station_km' || hasStation) && (s.id !== 'travel_h' || hasTravel)).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.id === 'station_km' && originName ? `Distance from ${originName}` : s.label}
                    </option>
                  ))}
                </select>
              </label>
              {hasCanton && (
                <label className="sort">
                  <GroupIcon />
                  <select value={groupBy} onChange={(e) => setGroupBy(e.target.value as GroupBy)} aria-label="Group by" title="Group by">
                    <option value="none">None</option>
                    <option value="canton">Canton</option>
                  </select>
                </label>
              )}
              <p className="muted" title={inViewOnly && listed && results ? `${listed.length} in the map area, of ${results.length} matching the filters` : undefined}>
                {count}
              </p>
            </div>}
            {lists && results?.length === 0 && !myHikes.length && (
              <p className="muted empty">
                {filters.favourites && !favourites.size ? 'No favourites yet: open a hike and tap its star.' : 'No hikes match. Try widening a filter.'}
              </p>
            )}
            {lists && !!results?.length && listed?.length === 0 && (
              <p className="muted empty">None in this part of the map. Zoom out or move the map.</p>
            )}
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
      </div>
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

type ChipId = 'km' | 'time' | 'ascent' | 'fitness' | 'technique' | 'station' | 'travel' | 'day' | 'snow'

const grades = (list: Grade[]) => (list.length === GRADES.length ? null : list.length ? list.join(', ') : 'none')
const km = (v: number) => `${v} km`
const cm = (v: number) => `${v} cm`

const CHIPS: { id: ChipId; label: string; rare?: boolean; value: (f: Filters) => string | null }[] = [
  { id: 'km', label: 'Length', value: (f) => rangeText(BOUNDS.km, f.km, km) },
  { id: 'time', label: 'Time', value: (f) => rangeText(BOUNDS.time, f.time, formatHours)?.replace(/^/, 'Time ') ?? null },
  { id: 'ascent', label: 'Ascent', value: (f) => rangeText(BOUNDS.ascent, f.ascent, (v) => `${v.toLocaleString('de-CH')} m`)?.replace(/^/, '↑ ') ?? null },
  { id: 'fitness', label: 'Fitness', value: (f) => grades(f.fitness) && `Fitness: ${grades(f.fitness)}` },
  { id: 'technique', label: 'Technique', value: (f) => grades(f.technique) && `Technique: ${grades(f.technique)}` },
  { id: 'station', label: 'From station', rare: true, value: (f) => rangeText(BOUNDS.station, f.station, km) }, // the chip adds "from <station>"
  { id: 'travel', label: 'Transport', rare: true, value: (f) => rangeText(BOUNDS.travel, f.travel, formatHours)?.replace(/^/, 'Transport ') ?? null },
  { id: 'day', label: 'Whole day', rare: true, value: (f) => rangeText(BOUNDS.day, f.day, formatHours)?.replace(/^/, 'Day ') ?? null },
  { id: 'snow', label: 'Snow', value: (f) => rangeText(BOUNDS.snow, f.snow, cm)?.replace(/^/, 'Snow ') ?? null },
]

function WeatherLine({ day }: { day: ReturnType<typeof dayFor> }) {
  return <span className="muted">{day ? summary(day) : 'No forecast'}</span>
}
