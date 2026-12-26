import { type ReactNode, useEffect, useMemo, useRef, useState } from 'react'
import { SheetHead } from '../shared/Sheet'
import { sheetClass, useSheet } from '../shared/useSheet'
import { useScrollFade } from '../shared/useScrollFade'
import type { TrailKind } from '../../data_providers/openstreetmap/api'
import { formatHours } from '../shared/format'
import { TRAIL_COLOR, trailFacts, trailTraits, type ListedTrail } from '../trails/trailText'
import { ChipIcon, FiltersPill, GradeField, RangeField, SortIcon, type IconId } from './chips'
import { rangeText } from './filters'
import {
  DEFAULT_TRAIL_FILTERS,
  TRAIL_BOUNDS,
  TRAIL_GRADES,
  TRAIL_KINDS,
  TRAIL_SORTS,
  TRAIL_STYLES,
  WIND_LIMITS,
  sortTrails,
  type TrailFilters,
  type TrailSort,
} from './trailFilters'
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

type Props = {
  text: string // the search, shared with the hikes
  place: Place | null // the place picked: the list is the trails near it
  onPlace: (place: Place) => boolean // a place picked from the search: the map goes there; false: called off (an unsaved hike kept)
  panelOpen: boolean // a trail or another thing is open in a panel
  menu: ReactNode // the app menu (☰ Walter: About, Data and Settings), at the bar's left end; the lens at its right end shows the results
  onText: (text: string) => void
  filters: TrailFilters
  onChange: (filters: TrailFilters) => void
  results: ListedTrail[] | null // null while loading: all trails matching the filters
  listed: ListedTrail[] | null // what the list shows: `results`, or only those in the map view
  inViewOnly: boolean
  onInViewOnly: (value: boolean) => void
  loadError: boolean
  total: number
  selectedId: string | null
  onSelect: (id: string) => void
  onHover: (id: string | null) => void
  originName: string | null // start station, for labels
  kinds: TrailKind[] // the kinds the activity has (Cross-country skiing: the ski trails only)
  wind: 'off' | 'loading' | 'ready' | 'none' // the Wind filter: not in the activity, the forecast loading, ready, none for the day
}

type ChipId = 'km' | 'time' | 'ascent' | 'descent' | 'difficulty' | 'style' | 'station'

const km = (v: number) => `${v} km`
const m = (v: number) => `${v.toLocaleString('de-CH')} m`
const picked = <T,>(list: T[], all: T[]) => (list.length === all.length ? null : list.length ? list.join(', ') : 'none')

const CHIPS: { id: ChipId; label: string; value: (f: TrailFilters) => string | null }[] = [
  { id: 'km', label: 'Length', value: (f) => rangeText(TRAIL_BOUNDS.km, f.km, km) },
  { id: 'time', label: 'Time', value: (f) => rangeText(TRAIL_BOUNDS.time, f.time, formatHours)?.replace(/^/, 'Time ') ?? null },
  { id: 'ascent', label: 'Ascent', value: (f) => rangeText(TRAIL_BOUNDS.ascent, f.ascent, m)?.replace(/^/, '↑ ') ?? null },
  { id: 'descent', label: 'Descent', value: (f) => rangeText(TRAIL_BOUNDS.descent, f.descent, m)?.replace(/^/, '↓ ') ?? null },
  { id: 'difficulty', label: 'Difficulty', value: (f) => picked(f.difficulty, TRAIL_GRADES) },
  { id: 'style', label: 'Style', value: (f) => picked(f.style, TRAIL_STYLES) },
  { id: 'station', label: 'From station', value: (f) => rangeText(TRAIL_BOUNDS.station, f.station, km) },
]
const CHIP_ICON: Record<ChipId, IconId> = { km: 'km', time: 'time', ascent: 'ascent', descent: 'descent', difficulty: 'difficulty', style: 'style', station: 'station' }

/** The ski trails' and sledge runs' search, filter chips and results list (an activity that lists trails, e.g. Cross-country
 *  skiing). An activity with one kind has no Ski / Sledge chip, nor the other kind's chips. */
export function TrailFilterPanel({ text, onText, place, onPlace, panelOpen, menu, filters, onChange, results, listed, inViewOnly, onInViewOnly, loadError, total, selectedId, onSelect, onHover, originName, kinds, wind }: Props) {
  const places = usePlaces(text)
  const { visible, setVisible, closeOnPhone } = useResultsOpen(panelOpen) // the results (a bottom sheet on a phone)
  const [chip, setChip] = useState<ChipId | 'wind' | null>(null) // the filter whose popover is open
  const [sort, setSort] = useSort<TrailSort>('name', place)
  const rowRef = useRef<HTMLDivElement>(null)
  useScrollFade(rowRef, visible)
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
  const set = <K extends keyof TrailFilters>(key: K, value: TrailFilters[K]) => onChange({ ...filters, [key]: value })
  const sorted = useMemo(() => {
    if (!listed || sort !== 'place') return listed && sort !== 'place' ? sortTrails(listed, sort) : []
    return place ? sortTrails(listed, 'name').map((t) => ({ t, km: kmFrom(place, [t.point]) })).sort((a, b) => a.km - b.km).map(({ t }) => t) : []
  }, [listed, sort, place])

  const both = kinds.length > 1
  const ski = kinds.includes('ski') && (!both || filters.kinds.includes('ski'))
  const sledge = kinds.includes('sledge') && (!both || filters.kinds.includes('sledge'))
  const chips = CHIPS.filter((c) => (c.id !== 'station' || !!originName) && (c.id !== 'ascent' || ski) && (c.id !== 'descent' || sledge) && (c.id !== 'style' || ski))
  const activeCount =
    chips.filter((c) => c.value(filters)).length +
    (filters.lit ? 1 : 0) +
    (wind !== 'off' && filters.wind !== null ? 1 : 0) +
    (both && filters.kinds.length !== TRAIL_KINDS.length ? 1 : 0)
  const active = activeCount > 0
  const clear = () => {
    onChange(DEFAULT_TRAIL_FILTERS)
    setChip(null)
  }
  // Ski trails or sledge runs: a click shows only that kind, a second click both again
  const pickKind = (k: TrailKind) => set('kinds', filters.kinds.length === 1 && filters.kinds[0] === k ? TRAIL_KINDS : [k])
  const searchLabel = both ? 'Search ski trails and sledge runs' : kinds[0] === 'sledge' ? 'Search sledge runs' : 'Search ski trails'
  const count = loadError
    ? 'Could not load the trails'
    : results
      ? inViewOnly && listed
        ? `${listed.length.toLocaleString('de-CH')}/${results.length.toLocaleString('de-CH')}`
        : `${results.length.toLocaleString('de-CH')} of ${total.toLocaleString('de-CH')} trails`
      : '…'
  const pickPlace = (p: Place) => {
    if (!onPlace(p)) return
    addRecent({ kind: 'place', place: p })
    closeOnPhone('place')
  }

  return (
    <div className="sidebar" onKeyDown={(e) => resultKeys(e, visible, setVisible)}>
      <SearchBar menu={menu} label={searchLabel} text={text} place={place} onText={onText} visible={visible} onVisible={setVisible} />
      <LoadingIndicator />

      {/* The chips only while searching and filtering (the results open); closed, a pill says filters are set */}
      {!visible && active && <FiltersPill count={activeCount} onOpen={() => setVisible(true)} onClear={clear} />}
      {visible && <div className="filter-row" ref={rowRef} role="toolbar" aria-label="Filters">
        {/* the map area: a scope, not a filter; not counted in the pill, and Clear leaves it */}
        <button className="filter-chip" aria-pressed={inViewOnly} title="Only the trails in the part of the map you see"
          onClick={() => onInViewOnly(!inViewOnly)}>
          <ChipIcon id="area" />
          Map area only
        </button>
        {both && TRAIL_KINDS.map((k) => (
          <button key={k} className="filter-chip" aria-pressed={filters.kinds.length === 1 && filters.kinds[0] === k}
            title={`Only the ${k === 'ski' ? 'cross-country ski trails' : 'sledge runs'}`} onClick={() => pickKind(k)}>
            <ChipIcon id={k} />
            {k === 'ski' ? 'Ski trails' : 'Sledge runs'}
          </button>
        ))}
        {chips.map((c) => {
          const from = c.id === 'station' && originName ? ` from ${originName}` : ''
          const value = c.value(filters)
          const label = c.id === 'difficulty' || c.id === 'style' ? (value ? `${c.label}: ${value}` : c.label) : value ? `${value}${from}` : c.id === 'station' ? `Distance${from}` : c.label
          return (
            <div key={c.id} className="filter-chip-wrap">
              <button className="filter-chip" aria-pressed={!!value} aria-expanded={chip === c.id} onClick={() => setChip(chip === c.id ? null : c.id)}>
                <ChipIcon id={CHIP_ICON[c.id]} />
                {label} <span className="filter-chip-caret" aria-hidden="true">▾</span>
              </button>
              {chip === c.id && (
                <div className="filter-popover" role="dialog" aria-label={c.label}>
                  {c.id === 'km' && <RangeField label="Length" bounds={TRAIL_BOUNDS.km} value={filters.km} onChange={(v) => set('km', v)} format={km} />}
                  {c.id === 'time' && <RangeField label={sledge ? "Time (skiing; a sledge run's walk up and ride down)" : 'Time'} bounds={TRAIL_BOUNDS.time} value={filters.time} onChange={(v) => set('time', v)} format={formatHours} />}
                  {c.id === 'ascent' && <RangeField label={both ? 'Ascent (ski trails)' : 'Ascent'} bounds={TRAIL_BOUNDS.ascent} value={filters.ascent} onChange={(v) => set('ascent', v)} format={m} />}
                  {c.id === 'descent' && <RangeField label="Descent (sledge runs)" bounds={TRAIL_BOUNDS.descent} value={filters.descent} onChange={(v) => set('descent', v)} format={m} />}
                  {c.id === 'station' && (
                    <RangeField label={`Distance from ${originName ?? 'the start station'}`} bounds={TRAIL_BOUNDS.station} value={filters.station} onChange={(v) => set('station', v)} format={km} />
                  )}
                  {c.id === 'difficulty' && <GradeField label="Difficulty" value={filters.difficulty} options={TRAIL_GRADES} onChange={(v) => set('difficulty', v)} />}
                  {c.id === 'style' && <GradeField label="Groomed for" value={filters.style} options={TRAIL_STYLES} onChange={(v) => set('style', v)} />}
                </div>
              )}
            </div>
          )
        })}
        {wind !== 'off' && (
          <div className="filter-chip-wrap">
            <button className="filter-chip" aria-pressed={filters.wind !== null && wind === 'ready'} aria-expanded={chip === 'wind'} disabled={wind !== 'ready'}
              title={wind === 'none' ? 'No wind forecast for the hiking day (MeteoSwiss forecasts today and tomorrow)' : wind === 'loading' ? 'Loading the wind forecast…' : 'The day\'s gusts on the trail'}
              onClick={() => setChip(chip === 'wind' ? null : 'wind')}>
              <ChipIcon id="wind" />
              {filters.wind !== null && wind === 'ready' ? `Gusts ≤ ${filters.wind} km/h` : 'Wind'} <span className="filter-chip-caret" aria-hidden="true">▾</span>
            </button>
            {chip === 'wind' && (
              <div className="filter-popover" role="dialog" aria-label="Wind">
                <p className="filter-popover-label">The day's gusts on the trail (8:00-16:00), at most</p>
                <div className="filter-options">
                  {[null, ...WIND_LIMITS].map((limit) => (
                    <button key={limit ?? 'any'} className="filter-chip" aria-pressed={filters.wind === limit} onClick={() => set('wind', limit)}>
                      {limit === null ? 'Any' : `${limit} km/h`}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
        <button className="filter-chip" aria-pressed={filters.lit} onClick={() => set('lit', !filters.lit)} title="Only the trails lit in the evening">
          <ChipIcon id="lit" />
          Lit
        </button>
        {active && (
          <button className="filter-clear" onClick={clear}>
            Clear
          </button>
        )}
      </div>}

      <div className={`sidebar-cards ${sheetClass(snap)}${visible ? ' shown' : ''}`} inert={!visible}>
        <SheetHead snap={snap} onSnap={setSnap} snaps={['half', 'full']} onDismiss={() => setVisible(false)} what="results" />
        <section className="card results" aria-label="Results">
          {!text.trim() && !place && (
            <RecentSearches shows={(r) => r.kind !== 'hike'}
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
          <h3 className="place-results-head results-kind muted">{both ? 'Trails' : kinds[0] === 'sledge' ? 'Sledge runs' : 'Ski trails'}{place && ` near ${place.name}`}</h3>
          <div className="results-head">
            <label className="sort">
              <SortIcon />
              <select value={sort} onChange={(e) => setSort(e.target.value as TrailSort | 'place')} aria-label="Sort by">
                {place && <option value="place">Nearest</option>}
                {TRAIL_SORTS.filter((s) => s.id !== 'station_km' || !!originName).map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.id === 'station_km' && originName ? `Distance from ${originName}` : s.label}
                  </option>
                ))}
              </select>
            </label>
            <p className="muted">{count}</p>
          </div>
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
                    <span className="muted">{trailTraits(t)}{place ? ` · ${awayText(kmFrom(place, [t.point]), place)}` : t.station_km !== null && ` · ${Math.round(t.station_km)} km away`}{t.wind && ` · gusts ${t.wind.gust} km/h`}</span>
                  </span>
                </button>
              </li>
            ))}
          </ol>
        </section>
      </div>
    </div>
  )
}
