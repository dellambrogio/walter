// The filter chips' parts, shared by the hikes' filters (FilterPanel) and the trails' (TrailFilterPanel): a chip,
// a range and a grade field in its popover, the clear button, the icons.

import type { CSSProperties, ReactNode } from 'react'
import type { Grade } from '../../data_providers/swissmobility/api'
import type { Condition } from '../../data_providers/meteoswiss/weather'
import { GRADES, type Range } from './filters'

/** The chips' icons: the hikes' filters, the weather's conditions, and the trails' own */
export type IconId = 'area' | 'km' | 'time' | 'ascent' | 'fitness' | 'technique' | 'station' | 'travel' | 'day' | 'snow' | 'fog' | 'wind' | Condition
  | 'descent' | 'difficulty' | 'style' | 'lit' | 'ski' | 'sledge'

export function Chip({ pressed, onClick, title, disabled, children }: { pressed: boolean; onClick: () => void; title?: string; disabled?: boolean; children: ReactNode }) {
  return (
    <button className="chip" aria-pressed={pressed} onClick={onClick} title={title} disabled={disabled}>
      {children}
    </button>
  )
}

/** In place of the filter chips while the results are closed, with filters set: how many, a click opens the
 *  results and the chips again, × clears them. No filters set, nothing shows. */
export function FiltersPill({ count, onOpen, onClear }: { count: number; onOpen: () => void; onClear: () => void }) {
  return (
    <div className="filter-row" role="toolbar" aria-label="Filters">
      <span className="filters-pill">
        <button className="filters-pill-open" onClick={onOpen} title="Show the filters and the results">
          Filters · {count}
        </button>
        <button className="filters-pill-clear disc" onClick={onClear} aria-label="Clear the filters" title="Clear the filters">
          ×
        </button>
      </span>
    </div>
  )
}

/** A filter's value on its label row: "any" while unset; else the value (if any) and × to clear it. */
export function FieldValue({ text, onClear }: { text: string | null; onClear?: () => void }) {
  if (!onClear) return <span className="field-value any">any</span>
  return (
    <span className="field-value">
      {text}
      <button type="button" className="field-clear disc" onClick={onClear} aria-label="Clear" title="Clear">
        ×
      </button>
    </span>
  )
}

/** Fitness, technique or a trail's difficulty: nothing picked is any. */
export function GradeField<T extends string = Grade>({ label, value, onChange, options = GRADES as T[] }: { label: string; value: T[]; onChange: (v: T[]) => void; options?: T[] }) {
  const any = value.length === options.length
  return (
    <fieldset className={any ? undefined : 'active'}>
      <legend>
        {label}
        <FieldValue text={null} onClear={any ? undefined : () => onChange(options)} />
      </legend>
      <div className="chips">
        {options.map((g) => (
          <Chip key={g} pressed={!any && value.includes(g)} onClick={() => onChange(pickGrade(value, g, options))}>
            {g}
          </Chip>
        ))}
      </div>
    </fieldset>
  )
}

/** Grades: nothing picked means any; the first click picks only that grade, the last one unpicked goes back to any. */
function pickGrade<T>(list: T[], g: T, options: T[]): T[] {
  if (list.length === options.length) return [g]
  const next = list.includes(g) ? list.filter((x) => x !== g) : [...list, g]
  return next.length === 0 || next.length === options.length ? options : next
}

type RangeProps = {
  label: string
  bounds: { min: number; max: number; step: number }
  value: Range
  onChange: (value: Range) => void
  format: (v: number) => string
}

/** Two overlapping native range inputs: keyboard and screen-reader friendly. The top end means "and more". */
export function RangeField({ label, bounds, value: [lo, hi], onChange, format }: RangeProps) {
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
export function SortIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M5 13V3M2.5 5.5 5 3l2.5 2.5M11 3v10M8.5 10.5 11 13l2.5-2.5" />
    </svg>
  )
}

/** The results' Group by: rows under two headings */
export function GroupIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2 3h6M4 6h10M4 8.5h10M2 11.5h6M4 14h10" />
    </svg>
  )
}

/** Line icons before the filter chips' text, 14 px, in the text colour */
const CHIP_ICONS: Record<IconId, ReactNode> = {
  // a viewfinder's corners: the map's area
  area: <path d="M2 5.5V2h3.5M10.5 2H14v3.5M14 10.5V14h-3.5M5.5 14H2v-3.5" />,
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
  // wind: three gusting lines
  wind: <path d="M2 6h8a2 2 0 1 0-2-2M2 9.5h11a2 2 0 1 1-2 2M2 13h5" />,
  // a peak above a layer of fog
  fog: <><path d="M3.5 9 8 2.5 12.5 9" /><path d="M1.5 10.5h13M3 13h10" /></>,
  sunny: <><circle cx="8" cy="8" r="3" /><path d="M8 1.5v1.5M8 13v1.5M1.5 8H3M13 8h1.5M3.4 3.4l1 1M11.6 11.6l1 1M3.4 12.6l1-1M11.6 4.4l1-1" /></>,
  // the trails': a falling line with an arrow
  descent: <path d="M2 3l4 4.5 3-2.5 5 6M10.5 11H14V7.5" />,
  // a gauge
  difficulty: <><path d="M2.5 11.5a5.5 5.5 0 0 1 11 0" /><path d="M8 11.5l3-4" /></>,
  // two ski tracks
  style: <path d="M5 2v12M11 2v12M3 5h4M9 8h4M3 11h4" />,
  // a lamp post
  lit: <><path d="M6 14.5V5a2 2 0 0 1 2-2h3" /><path d="M10 3h3l-1 2.5h-2z" /><path d="M4 14.5h4" /></>,
  // a skier's skis and poles
  ski: <path d="M2 13l12-2M4 4l5 8M11 3l-2 9" />,
  // a sledge
  sledge: <><path d="M2.5 11.5h9.5a2 2 0 0 0 2-2" /><path d="M4 11.5v-3h7v3M5.5 8.5V6.5h4v2" /></>,
}

export function ChipIcon({ id }: { id: IconId }) {
  return (
    <svg className="filter-chip-icon" viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {CHIP_ICONS[id]}
    </svg>
  )
}
