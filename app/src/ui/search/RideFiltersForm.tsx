import type { RideKind } from '../../data_providers/openstreetmap/api'
import { LayerRow } from '../dock/LayersDrawer'
import { rideLabel } from '../rides/rideText'
import { formatHours } from '../shared/format'
import { CheckIcon } from '../shared/CheckIcon'
import { StarIcon } from '../shared/StarIcon'
import { Chip, ChipIcon, GradeField, RangeField } from './chips'
import { busyText, km, metres } from './filterText'
import { BUSY_LIMITS, isOpenRide, RIDE_BOUNDS, RIDE_KINDS, RIDE_LEVELS, RIDE_SURFACES, type RideFilters as Filters } from './rideFilters'

type Props = {
  filters: Filters
  onChange: (filters: Filters) => void
  inViewOnly: boolean
  onInViewOnly: (value: boolean) => void
  originName: string | null // the start station
  kinds: RideKind[] // the kinds the activity has
  known: boolean // the surfaces and the traffic are in the bundle
  anyDone: boolean // one is marked as ridden
}

/** The cycling, mountain bike and skating routes' filters, in the Filters drawer */
export function RideFilters({ filters, onChange, inViewOnly, onInViewOnly, originName, kinds, known, anyDone }: Props) {
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => onChange({ ...filters, [key]: value })
  return (
    <>
      <LayerRow label="Map area only" note="The routes in the part of the map you see" on={inViewOnly} onClick={() => onInViewOnly(!inViewOnly)}>
        <ChipIcon id="area" />
      </LayerRow>
      {kinds.length > 1 && (
        <fieldset>
          <legend>Kind</legend>
          <div className="chips">
            {/* a click shows only that kind, a second click all again */}
            {kinds.map((k) => {
              const only = filters.kinds.length === 1 && filters.kinds[0] === k
              return <Chip key={k} pressed={only} onClick={() => set('kinds', only ? RIDE_KINDS : [k])}>{rideLabel(k)}s</Chip>
            })}
          </div>
        </fieldset>
      )}
      <RangeField label="Length" bounds={RIDE_BOUNDS.km} value={filters.km} onChange={(v) => set('km', v)} format={km} />
      <RangeField label="Time (about)" bounds={RIDE_BOUNDS.time} value={filters.time} onChange={(v) => set('time', v)} format={formatHours} />
      <RangeField label="Ascent" bounds={RIDE_BOUNDS.ascent} value={filters.ascent} onChange={(v) => set('ascent', v)} format={metres} />
      {(known || filters.surface !== null) && (
        <fieldset>
          <legend>Surface</legend>
          <div className="chips">
            <Chip pressed={filters.surface === null} onClick={() => set('surface', null)}>Any</Chip>
            {RIDE_SURFACES.map((s) => <Chip key={s.id} pressed={filters.surface === s.id} title={s.about} onClick={() => set('surface', s.id)}>{s.label}</Chip>)}
          </div>
          {filters.surface && <p className="muted">{RIDE_SURFACES.find((s) => s.id === filters.surface)!.about}</p>}
        </fieldset>
      )}
      {(known || filters.busy !== null) && (
        <fieldset>
          <legend>On busy roads, at most</legend>
          <div className="chips">
            {[null, ...BUSY_LIMITS].map((limit) => (
              <Chip key={limit ?? 'any'} pressed={filters.busy === limit} title="Over 5’000 vehicles a day" onClick={() => set('busy', limit)}>{busyText(limit)}</Chip>
            ))}
          </div>
        </fieldset>
      )}
      <GradeField label="Fitness" value={filters.fitness} options={RIDE_LEVELS} onChange={(v) => set('fitness', v)} />
      {kinds.some((k) => k !== 'cycling') && <GradeField label="Technique" value={filters.technique} options={RIDE_LEVELS} onChange={(v) => set('technique', v)} />}
      {(originName || !isOpenRide('station', filters.station)) && (
        <RangeField label={`Distance from ${originName ?? 'the start station'}`} bounds={RIDE_BOUNDS.station} value={filters.station} onChange={(v) => set('station', v)} format={km} />
      )}
      <LayerRow label="No closures" note="Without the routes with a closure on the way" on={filters.open} onClick={() => set('open', !filters.open)}>
        <ChipIcon id="km" />
      </LayerRow>
      <LayerRow label="Favourites" note="The routes and stages you starred in their panel" on={filters.favourites} onClick={() => set('favourites', !filters.favourites)}>
        <StarIcon filled={filters.favourites} size={16} />
      </LayerRow>
      {(anyDone || filters.hideDone) && (
        <LayerRow label="Hide ridden" note="Without the routes and stages you marked as ridden" on={filters.hideDone} onClick={() => set('hideDone', !filters.hideDone)}>
          <CheckIcon filled={filters.hideDone} size={16} />
        </LayerRow>
      )}
    </>
  )
}
