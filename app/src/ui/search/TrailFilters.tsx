import type { TrailKind } from '../../data_providers/openstreetmap/api'
import { LayerRow } from '../dock/LayersDrawer'
import { formatHours } from '../shared/format'
import { Chip, ChipIcon, GradeField, RangeField } from './chips'
import { km, metres } from './filterText'
import type { LayerState } from './HikeFilters'
import { isOpenTrail, TRAIL_BOUNDS, TRAIL_GRADES, TRAIL_KINDS, TRAIL_STYLES, WIND_LIMITS, type TrailFilters as Filters } from './trailFilters'

type Props = {
  filters: Filters
  onChange: (filters: Filters) => void
  inViewOnly: boolean
  onInViewOnly: (value: boolean) => void
  originName: string | null // the start station
  kinds: TrailKind[] // the kinds the activity has (Cross-country skiing: the ski trails only)
  wind: LayerState // off: not in the activity
}

/** The ski trails' and sledge runs' filters, in the Filters drawer. An activity with one kind has no choice of kind, nor
 *  the other kind's filters. */
export function TrailFilters({ filters, onChange, inViewOnly, onInViewOnly, originName, kinds, wind }: Props) {
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => onChange({ ...filters, [key]: value })
  const both = kinds.length > 1
  const ski = kinds.includes('ski') && (!both || filters.kinds.includes('ski'))
  const sledge = kinds.includes('sledge') && (!both || filters.kinds.includes('sledge'))
  const windOff = { off: undefined, loading: 'Loading the wind forecast…', none: 'No wind forecast for the hiking day', ready: undefined }[wind]
  return (
    <>
      <LayerRow label="Map area only" note="The trails in the part of the map you see" on={inViewOnly} onClick={() => onInViewOnly(!inViewOnly)}>
        <ChipIcon id="area" />
      </LayerRow>
      {both && (
        <fieldset>
          <legend>Kind</legend>
          <div className="chips">
            {/* a click shows only that kind, a second click both again */}
            {TRAIL_KINDS.map((k) => {
              const only = filters.kinds.length === 1 && filters.kinds[0] === k
              return <Chip key={k} pressed={only} onClick={() => set('kinds', only ? TRAIL_KINDS : [k])}>{k === 'ski' ? 'Ski trails' : 'Sledge runs'}</Chip>
            })}
          </div>
        </fieldset>
      )}
      <RangeField label="Length" bounds={TRAIL_BOUNDS.km} value={filters.km} onChange={(v) => set('km', v)} format={km} />
      <RangeField label={sledge ? 'Time (sledging: the walk up and the ride)' : 'Time'} bounds={TRAIL_BOUNDS.time} value={filters.time} onChange={(v) => set('time', v)} format={formatHours} />
      {ski && <RangeField label={both ? 'Ascent (ski trails)' : 'Ascent'} bounds={TRAIL_BOUNDS.ascent} value={filters.ascent} onChange={(v) => set('ascent', v)} format={metres} />}
      {sledge && <RangeField label="Descent (sledge runs)" bounds={TRAIL_BOUNDS.descent} value={filters.descent} onChange={(v) => set('descent', v)} format={metres} />}
      <GradeField label="Difficulty" value={filters.difficulty} options={TRAIL_GRADES} onChange={(v) => set('difficulty', v)} />
      {ski && <GradeField label="Groomed for" value={filters.style} options={TRAIL_STYLES} onChange={(v) => set('style', v)} />}
      {(originName || !isOpenTrail('station', filters.station)) && (
        <RangeField label={`Distance from ${originName ?? 'the start station'}`} bounds={TRAIL_BOUNDS.station} value={filters.station} onChange={(v) => set('station', v)} format={km} />
      )}
      {wind !== 'off' && (
        <fieldset>
          <legend>The day’s gusts, at most</legend>
          <div className="chips">
            {[null, ...WIND_LIMITS].map((limit) => (
              <Chip key={limit ?? 'any'} pressed={!windOff && filters.wind === limit} disabled={!!windOff} title={windOff} onClick={() => set('wind', limit)}>
                {limit === null ? 'Any' : `${limit} km/h`}
              </Chip>
            ))}
          </div>
          {windOff && <p className="muted">{windOff}</p>}
        </fieldset>
      )}
      <LayerRow label="Lit" note="The trails lit in the evening" on={filters.lit} onClick={() => set('lit', !filters.lit)}>
        <ChipIcon id="lit" />
      </LayerRow>
    </>
  )
}
