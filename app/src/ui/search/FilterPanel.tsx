import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { formatHours } from '../shared/format'
import type { Grade, StageSummary } from '../../data_providers/swissmobility/api'
import type { Weather } from '../../data_providers/meteoswiss/api'
import { BOUNDS, DEFAULT_FILTERS, GRADES, type Filters, type Range } from './filters'
import { levelColor } from '../shared/levels'
import { CONDITIONS, dayFor, summary, type Condition } from '../../data_providers/meteoswiss/weather'
import type { MyHikeProperties } from '../../storage/myHikes'
import { MY_HIKES_COLOR } from '../../layers/myHikes'
import { StarIcon } from '../shared/StarIcon'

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
  myHikes: MyHikeProperties[] // those matching the search and filters, listed first
  onOpenMyHike: (id: number) => void
  favourites: ReadonlySet<string> // the starred stages
  lists: boolean // the mode lists hikes (a level, or My Hikes): without, no filters, and the list says why it's empty
}

export function FilterPanel({ filters, onChange, results, listed, inViewOnly, onInViewOnly, loadError, total, selectedId, onSelect, onHover, originName, weather, weatherOn, fog, snow, myHikes, onOpenMyHike, favourites, lists }: Props) {
  const [visible, setVisible] = useState(false) // the results drawer
  const [chip, setChip] = useState<ChipId | null>(null) // the filter whose popover is open
  const rowRef = useRef<HTMLDivElement>(null)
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
  const [sort, setSort] = useState<Sort>('km')
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => onChange({ ...filters, [key]: value })
  const toggle = <T,>(list: T[], item: T) => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])

  const sorted = useMemo(() => {
    if (!listed) return []
    const byName = (a: StageSummary, b: StageSummary) =>
      a.route_name.localeCompare(b.route_name, 'de') || a.nr - b.nr
    const value = (s: StageSummary) => (sort === 'name' ? 0 : (s[sort] ?? Infinity))
    return [...listed].sort((a, b) => value(a) - value(b) || byName(a, b))
  }, [listed, sort])

  const hasStation = !!results?.some((s) => s.station_km !== null)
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
    (filters.favourites ? 1 : 0) // a hidden chip (its layer is off) doesn't count
  // A layer's chips filter only while the layer is on; off, they're greyed out and say so
  const weatherTip = !wxDay ? 'Set a hiking day in the calendar first' : null
  const fogTip = { off: null, loading: 'Loading the fog forecast…', none: 'No fog forecast for the hiking day', ready: null }[fog]
  const snowTip = {
    off: null,
    loading: 'Loading the snow model…',
    none: filters.wxDay ? 'No snow model for the hiking day' : 'Set a hiking day in the calendar first',
    ready: null,
  }[snow]
  const active = activeCount > 0
  const clear = () => {
    const next = { ...filters, weather: DEFAULT_FILTERS.weather, fog: false, favourites: false }
    for (const c of CHIPS) Object.assign(next, { [c.id]: DEFAULT_FILTERS[c.id] })
    onChange(next)
    setChip(null)
  }

  return (
    <div className="sidebar">
      <div className="search-bar">
        <button className="brand-toggle" onClick={() => setVisible(!visible)} aria-expanded={visible}
          aria-label={visible ? 'Hide results' : 'Show results'} title={visible ? 'Hide results' : 'Show results'}>
          <span className="brand-icon" aria-hidden="true">{visible ? '‹' : '☰'}</span>
          Walter
        </button>
        <input className="search" type="search" placeholder="Search hikes and places" aria-label="Search hikes and places" enterKeyHint="search"
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /* phone: Search on the keyboard puts it away to show the results */
          value={filters.text} onFocus={() => setVisible(true)} onChange={(e) => { set('text', e.target.value); setVisible(true) }} />
      </div>

      {lists && <div className="filter-row" ref={rowRef} role="toolbar" aria-label="Filters">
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
                    <RangeField label="Snow depth on the hiking day (MeteoSwiss model, the most at the ends and the middle)" bounds={BOUNDS.snow}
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
        {active && (
          <button className="filter-clear" onClick={clear}>
            Clear
          </button>
        )}
      </div>}

      <div className={`sidebar-cards${visible ? ' shown' : ''}`} inert={!visible}>
      <section className="card results" aria-label="Results">
            {!lists && <p className="muted empty">This mode lists no hikes: its routes are on the map. Hiking and Winter hiking list theirs.</p>}
            {lists && <div className="results-head">
              <label className="sort">
                <SortIcon />
                <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sort by">
                  {SORTS.filter((s) => (s.id !== 'station_km' || hasStation) && (s.id !== 'travel_h' || hasTravel)).map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.id === 'station_km' && originName ? `Distance from ${originName}` : s.label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="in-view">
                <input type="checkbox" checked={inViewOnly} onChange={(e) => onInViewOnly(e.target.checked)} />
                Map area only
              </label>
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
            <ol onMouseLeave={() => onHover(null)}>
              {myHikes.map((h) => (
                <li key={`my-${h.id}`}>
                  <button
                    onClick={() => {
                      onOpenMyHike(h.id)
                      if (matchMedia('(max-width: 720px), (max-height: 500px)').matches) {
                        setVisible(false)
                        ;(document.activeElement as HTMLElement | null)?.blur()
                      }
                    }}
                  >
                    <span className="swatch" style={{ background: MY_HIKES_COLOR }} />
                    <span className="result-text">
                      <strong>{h.name}</strong>
                      <span className="muted">
                        My Hikes · {h.km.toFixed(1)} km · {formatHours(h.time_h)} · ↑{h.ascent.toLocaleString('de-CH')} m
                      </span>
                    </span>
                  </button>
                </li>
              ))}
              {sorted.map((s) => (
                <li key={s.id}>
                  <button
                    className={s.id === selectedId ? 'selected' : undefined}
                    onClick={() => {
                      onSelect(s.id)
                      // on a phone (either way up) the route panel leaves little map: close the list (and the keyboard) so the hike shows
                      if (matchMedia('(max-width: 720px), (max-height: 500px)').matches) {
                        setVisible(false)
                        ;(document.activeElement as HTMLElement | null)?.blur()
                      }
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
                        {s.route_name}
                        {s.nr > 0 && <span className="muted"> · {s.nr}</span>}
                      </strong>
                      <span>
                        {s.from_name} → {s.to_name}
                      </span>
                      <span className="muted">
                        {s.km} km · {formatHours(s.time_h)} · ↑{s.ascent.toLocaleString('de-CH')} m
                        {s.station_km !== null && ` · ${Math.round(s.station_km)} km away`}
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
              ))}
            </ol>
      </section>
      </div>
    </div>
  )
}

type ChipId = 'km' | 'time' | 'ascent' | 'fitness' | 'technique' | 'station' | 'travel' | 'day' | 'snow'

/** The text of a range in use, or null at its bounds (not filtering). */
function rangeText(key: keyof typeof BOUNDS, [lo, hi]: Range, format: (v: number) => string): string | null {
  const { min, max } = BOUNDS[key]
  if (lo <= min && hi >= max) return null
  if (hi >= max) return `≥ ${format(lo)}`
  if (lo <= min) return `≤ ${format(hi)}`
  return lo === hi ? format(lo) : `${format(lo)}–${format(hi)}`
}
const grades = (list: Grade[]) => (list.length === GRADES.length ? null : list.length ? list.join(', ') : 'none')
const km = (v: number) => `${v} km`
const cm = (v: number) => `${v} cm`

const CHIPS: { id: ChipId; label: string; rare?: boolean; value: (f: Filters) => string | null }[] = [
  { id: 'km', label: 'Length', value: (f) => rangeText('km', f.km, km) },
  { id: 'time', label: 'Time', value: (f) => rangeText('time', f.time, formatHours)?.replace(/^/, 'Time ') ?? null },
  { id: 'ascent', label: 'Ascent', value: (f) => rangeText('ascent', f.ascent, (v) => `${v.toLocaleString('de-CH')} m`)?.replace(/^/, '↑ ') ?? null },
  { id: 'fitness', label: 'Fitness', value: (f) => grades(f.fitness) && `Fitness: ${grades(f.fitness)}` },
  { id: 'technique', label: 'Technique', value: (f) => grades(f.technique) && `Technique: ${grades(f.technique)}` },
  { id: 'station', label: 'From station', rare: true, value: (f) => rangeText('station', f.station, km) }, // the chip adds "from <station>"
  { id: 'travel', label: 'Transport', rare: true, value: (f) => rangeText('travel', f.travel, formatHours)?.replace(/^/, 'Transport ') ?? null },
  { id: 'day', label: 'Whole day', rare: true, value: (f) => rangeText('day', f.day, formatHours)?.replace(/^/, 'Day ') ?? null },
  { id: 'snow', label: 'Snow', value: (f) => rangeText('snow', f.snow, cm)?.replace(/^/, 'Snow ') ?? null },
]

function WeatherLine({ day }: { day: ReturnType<typeof dayFor> }) {
  return <span className="muted">{day ? summary(day) : 'No forecast'}</span>
}

function Chip({ pressed, onClick, title, disabled, children }: { pressed: boolean; onClick: () => void; title?: string; disabled?: boolean; children: ReactNode }) {
  return (
    <button className="chip" aria-pressed={pressed} onClick={onClick} title={title} disabled={disabled}>
      {children}
    </button>
  )
}

/** A filter's value on its label row: "any" while unset; else the value (if any) and × to clear it. */
function FieldValue({ text, onClear }: { text: string | null; onClear?: () => void }) {
  if (!onClear) return <span className="field-value any">any</span>
  return (
    <span className="field-value">
      {text}
      <button type="button" className="field-clear" onClick={onClear} aria-label="Clear" title="Clear">
        ×
      </button>
    </span>
  )
}

/** Fitness or technique: nothing picked is any. */
function GradeField({ label, value, onChange }: { label: string; value: Grade[]; onChange: (v: Grade[]) => void }) {
  const any = value.length === GRADES.length
  return (
    <fieldset className={any ? undefined : 'active'}>
      <legend>
        {label}
        <FieldValue text={null} onClear={any ? undefined : () => onChange(GRADES)} />
      </legend>
      <div className="chips">
        {GRADES.map((g) => (
          <Chip key={g} pressed={!any && value.includes(g)} onClick={() => onChange(pickGrade(value, g))}>
            {g}
          </Chip>
        ))}
      </div>
    </fieldset>
  )
}

/** Grades: nothing picked means any; the first click picks only that grade, the last one unpicked goes back to any. */
function pickGrade(list: Grade[], g: Grade): Grade[] {
  if (list.length === GRADES.length) return [g]
  const next = list.includes(g) ? list.filter((x) => x !== g) : [...list, g]
  return next.length === 0 || next.length === GRADES.length ? GRADES : next
}

type RangeProps = {
  label: string
  bounds: { min: number; max: number; step: number }
  value: Range
  onChange: (value: Range) => void
  format: (v: number) => string
}

/** Two overlapping native range inputs: keyboard and screen-reader friendly. The top end means "and more". */
function RangeField({ label, bounds, value: [lo, hi], onChange, format }: RangeProps) {
  const pct = (v: number) => ((v - bounds.min) / (bounds.max - bounds.min)) * 100
  const any = lo <= bounds.min && hi >= bounds.max
  const text = any
    ? null
    : hi >= bounds.max
      ? `${format(lo)}+`
      : lo <= bounds.min
        ? `≤ ${format(hi)}`
        : lo === hi
          ? format(lo)
          : `${format(lo)}–${format(hi)}`
  return (
    <fieldset className={`range${any ? '' : ' active'}`}>
      <legend>
        {label}
        <FieldValue text={text} onClear={any ? undefined : () => onChange([bounds.min, bounds.max])} />
      </legend>
      <div className="range-track" style={{ '--lo': `${pct(lo)}%`, '--hi': `${pct(hi)}%` } as CSSProperties}>
        <input type="range" aria-label={`${label} minimum`} {...bounds} value={lo}
          onChange={(e) => onChange([Math.min(Number(e.target.value), hi), hi])} />
        <input type="range" aria-label={`${label} maximum`} {...bounds} value={hi}
          onChange={(e) => onChange([lo, Math.max(Number(e.target.value), lo)])} />
      </div>
    </fieldset>
  )
}

/** Arrows up and down, before the sort menu */
function SortIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 13V3M2.5 5.5 5 3l2.5 2.5M11 3v10M8.5 10.5 11 13l2.5-2.5" />
    </svg>
  )
}

/** Line icons before the filter chips' text, 14 px, in the text colour */
const CHIP_ICONS: Record<ChipId | Condition | 'fog', ReactNode> = {
  // a winding path between two points
  km: <><circle cx="3.5" cy="12.5" r="1.5" /><circle cx="12.5" cy="3.5" r="1.5" /><path d="M5 12.5h4.5a2 2 0 0 0 0-4h-3a2 2 0 0 1 0-4H11" /></>,
  time: <><circle cx="8" cy="8" r="6" /><path d="M8 4.5V8l2.5 1.5" /></>,
  // a rising line with an arrow
  ascent: <path d="M2 13l4-4.5 3 2.5 5-6M10.5 5H14v3.5" />,
  fitness: <path d="M8 13.5S2 10 2 6a3 3 0 0 1 6-1 3 3 0 0 1 6 1c0 4-6 7.5-6 7.5z" />,
  // a peak with a rocky ridge
  technique: <path d="M1.5 13.5 6 5l2.5 4L10 7l4.5 6.5zM6 5l1 2.5" />,
  // a map pin
  station: <><path d="M8 14.5s-4.5-4.2-4.5-7.5a4.5 4.5 0 0 1 9 0c0 3.3-4.5 7.5-4.5 7.5z" /><circle cx="8" cy="7" r="1.5" /></>,
  // a train front
  travel: <><rect x="3.5" y="2" width="9" height="9.5" rx="2" /><path d="M3.5 7.5h9M6 14.5l1-3M10 14.5l-1-3" /><circle cx="6" cy="9.5" r=".4" /><circle cx="10" cy="9.5" r=".4" /></>,
  // a house: door to door
  day: <path d="M2.5 7.5 8 2.5l5.5 5M4 6.5v7h3v-4h2v4h3v-7" />,
  // a drop, crossed out
  dry: <><path d="M8 2s-4 4.6-4 7.5a4 4 0 0 0 8 0C12 6.6 8 2 8 2z" /><path d="M2.5 2.5l11 11" /></>,
  // a snowflake
  snow: <path d="M8 1.5v13M2.4 4.75l11.2 6.5M2.4 11.25l11.2-6.5M6.5 2.5 8 4l1.5-1.5M6.5 13.5 8 12l1.5 1.5" />,
  // a peak above a layer of fog
  fog: <><path d="M3.5 9 8 2.5 12.5 9" /><path d="M1.5 10.5h13M3 13h10" /></>,
  sunny: <><circle cx="8" cy="8" r="3" /><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1" /></>,
}

function ChipIcon({ id }: { id: ChipId | Condition | 'fog' }) {
  return (
    <svg className="filter-chip-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {CHIP_ICONS[id]}
    </svg>
  )
}
