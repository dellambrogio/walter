import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { formatHours } from './format'
import type { Grade, StageSummary } from '../data_providers/swissmobility/api'
import type { Weather } from '../data_providers/meteoswiss/api'
import { BOUNDS, DEFAULT_FILTERS, GRADES, type Filters, type Range } from './filters'
import { levelColor } from './levels'
import { CONDITIONS, dayFor, summary, type Condition } from '../data_providers/meteoswiss/weather'

type Sort = 'km' | 'time_h' | 'ascent' | 'station_km' | 'travel_h' | 'name'
const SORTS: { id: Sort; label: string }[] = [
  { id: 'km', label: 'Distance' },
  { id: 'time_h', label: 'Time' },
  { id: 'ascent', label: 'Ascent' },
  { id: 'station_km', label: 'Distance from station' },
  { id: 'travel_h', label: 'Travel (OV)' },
  { id: 'name', label: 'Name' },
]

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
  visible: boolean // the cards are shown (from the dock's search button); the name always is
}

export function FilterPanel({ filters, onChange, results, listed, inViewOnly, onInViewOnly, loadError, total, selectedId, onSelect, onHover, originName, weather, visible }: Props) {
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
        ? `${listed.length.toLocaleString('de-CH')} in view · ${results.length.toLocaleString('de-CH')} match filters`
        : `${results.length.toLocaleString('de-CH')} of ${total.toLocaleString('de-CH')} hikes`
      : '…'

  const active = CHIPS.some((c) => c.value(filters)) || filters.weather.length > 0
  const clear = () => {
    const next = { ...filters, weather: DEFAULT_FILTERS.weather }
    for (const c of CHIPS) Object.assign(next, { [c.id]: DEFAULT_FILTERS[c.id] })
    onChange(next)
  }

  return (
    <div className="sidebar">
      <h1 className="brand">Walter</h1>
      <div className={`sidebar-cards${visible ? ' shown' : ''}`} inert={!visible}>

      <section className="card filters" aria-label="Filters">
        <input className="search" type="search" placeholder="Search routes and places" aria-label="Search routes and places"
          value={filters.text} onChange={(e) => set('text', e.target.value)} />
        <RangeField label="Distance" bounds={BOUNDS.km} value={filters.km} onChange={(v) => set('km', v)} format={(v) => `${v} km`} />
        <RangeField label="Hiking time" bounds={BOUNDS.time} value={filters.time} onChange={(v) => set('time', v)} format={formatHours} />
        <RangeField label="Ascent" bounds={BOUNDS.ascent} value={filters.ascent} onChange={(v) => set('ascent', v)} format={(v) => `${v.toLocaleString('de-CH')} m`} />
        {hasStation && (
          <RangeField label={`From ${originName ?? 'station'}`} bounds={BOUNDS.station} value={filters.station} onChange={(v) => set('station', v)} format={(v) => `${v} km`} />
        )}
        {hasTravel && (
          <>
            <RangeField label="Public transport each way" bounds={BOUNDS.travel} value={filters.travel} onChange={(v) => set('travel', v)} format={formatHours} />
            <RangeField label="Whole day" bounds={BOUNDS.day} value={filters.day} onChange={(v) => set('day', v)} format={formatHours} />
          </>
        )}
        {(['fitness', 'technique'] as const).map((key) => (
          <fieldset key={key}>
            <legend>{key === 'fitness' ? 'Fitness' : 'Technique'}</legend>
            <div className="chips">
              {GRADES.map((g) => (
                <Chip key={g} pressed={filters[key].includes(g)} onClick={() => set(key, toggle<Grade>(filters[key], g))}>
                  {g}
                </Chip>
              ))}
            </div>
          </fieldset>
        ))}
        <fieldset>
          <legend>
            Weather <span className="muted">{wxDay ? 'on the hiking day' : 'pick a hiking day in the dock'}</span>
          </legend>
          <div className="chips">
            {CONDITIONS.map((c) => (
              <Chip key={c.id} pressed={filters.weather.includes(c.id)} title={c.title} disabled={!wxDay}
                onClick={() => set('weather', toggle<Condition>(filters.weather, c.id))}>
                {c.label}
              </Chip>
            ))}
          </div>
        </fieldset>
        <label className="in-view">
          <input type="checkbox" checked={inViewOnly} onChange={(e) => onInViewOnly(e.target.checked)} />
          Only in map view
        </label>
        <label className="sort">
          Sort by{' '}
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
            {SORTS.filter((s) => (s.id !== 'station_km' || hasStation) && (s.id !== 'travel_h' || hasTravel)).map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <button className="reset" onClick={clear} disabled={!active}>
          Reset filters
        </button>
      </section>

      <section className="card results" aria-label="Results">
            <div className="results-head">
              <p className="muted">{count}</p>
            </div>
            {results?.length === 0 && <p className="muted empty">No hikes match. Try widening a filter.</p>}
            {!!results?.length && listed?.length === 0 && (
              <p className="muted empty">None in this part of the map. Zoom out or move the map.</p>
            )}
            <ol onMouseLeave={() => onHover(null)}>
              {sorted.map((s) => (
                <li key={s.id}>
                  <button
                    className={s.id === selectedId ? 'selected' : undefined}
                    onClick={() => onSelect(s.id)}
                    onMouseEnter={() => onHover(s.id)}
                    onFocus={() => onHover(s.id)}
                  >
                    <span className="swatch" style={{ background: levelColor(s.level) }} />
                    <span className="result-text">
                      <strong>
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

type ChipId = 'km' | 'time' | 'ascent' | 'fitness' | 'technique' | 'station' | 'travel' | 'day'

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

const CHIPS: { id: ChipId; label: string; rare?: boolean; value: (f: Filters) => string | null }[] = [
  { id: 'km', label: 'Distance', value: (f) => rangeText('km', f.km, km) },
  { id: 'time', label: 'Time', value: (f) => rangeText('time', f.time, formatHours)?.replace(/^/, 'Time ') ?? null },
  { id: 'ascent', label: 'Ascent', value: (f) => rangeText('ascent', f.ascent, (v) => `${v.toLocaleString('de-CH')} m`)?.replace(/^/, '↑ ') ?? null },
  { id: 'fitness', label: 'Fitness', value: (f) => grades(f.fitness) && `Fitness: ${grades(f.fitness)}` },
  { id: 'technique', label: 'Technique', value: (f) => grades(f.technique) && `Technique: ${grades(f.technique)}` },
  { id: 'station', label: 'From station', rare: true, value: (f) => rangeText('station', f.station, km)?.replace(/^/, 'Station ') ?? null },
  { id: 'travel', label: 'Transport', rare: true, value: (f) => rangeText('travel', f.travel, formatHours)?.replace(/^/, 'Transport ') ?? null },
  { id: 'day', label: 'Whole day', rare: true, value: (f) => rangeText('day', f.day, formatHours)?.replace(/^/, 'Day ') ?? null },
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
  const text =
    lo <= bounds.min && hi >= bounds.max
      ? 'any'
      : hi >= bounds.max
        ? `${format(lo)} or more`
        : lo <= bounds.min
          ? `up to ${format(hi)}`
          : lo === hi
            ? format(lo)
            : `${format(lo)} – ${format(hi)}`
  return (
    <fieldset className="range">
      <legend>
        {label} <span className="muted">{text}</span>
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
