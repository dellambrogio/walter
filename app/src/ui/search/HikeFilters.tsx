import { CONDITIONS } from '../../data_providers/meteoswiss/weather'
import { LayerRow } from '../dock/LayersDrawer'
import { CheckIcon } from '../shared/CheckIcon'
import { formatHours } from '../shared/format'
import { StarIcon } from '../shared/StarIcon'
import { ChipIcon, GradeField, RangeField } from './chips'
import { BOUNDS, isOpen, type Filters } from './filters'
import { cm, km, metres } from './filterText'

export type LayerState = 'off' | 'loading' | 'none' | 'ready' // a layer, and whether it has the hiking day

type Props = {
  filters: Filters
  onChange: (filters: Filters) => void
  inViewOnly: boolean
  onInViewOnly: (value: boolean) => void
  originName: string | null // the start station
  // A layer's filters show only while it's on, greyed out saying why while it can't answer
  weather: LayerState
  fog: LayerState
  snow: LayerState
  anyDone: boolean // something is marked as done
}

/** The hikes' filters, in the Filters drawer */
export function HikeFilters({ filters, onChange, inViewOnly, onInViewOnly, originName, weather, fog, snow, anyDone }: Props) {
  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => onChange({ ...filters, [key]: value })
  const weatherOff = weather === 'ready' ? undefined : !filters.wxDay ? 'Set a hiking day in the calendar first' : weather === 'loading' ? 'No forecast yet' : 'No forecast for the hiking day'
  const fogOff = { off: undefined, loading: 'Loading the fog forecast…', none: 'No fog forecast for the hiking day', ready: undefined }[fog]
  const snowOff = { off: undefined, loading: 'Loading the snow model…', none: filters.wxDay ? 'No snow model for the hiking day' : 'No snow model for today', ready: undefined }[snow]
  return (
    <>
      {/* a scope, not a filter: not counted, and neither Clear nor a preset changes it */}
      <LayerRow label="Map area only" note="The hikes in the part of the map you see" on={inViewOnly} onClick={() => onInViewOnly(!inViewOnly)}>
        <ChipIcon id="area" />
      </LayerRow>
      <RangeField label="Length" bounds={BOUNDS.km} value={filters.km} onChange={(v) => set('km', v)} format={km} />
      <RangeField label="Time" bounds={BOUNDS.time} value={filters.time} onChange={(v) => set('time', v)} format={formatHours} />
      <RangeField label="Ascent" bounds={BOUNDS.ascent} value={filters.ascent} onChange={(v) => set('ascent', v)} format={metres} />
      <GradeField label="Fitness" value={filters.fitness} onChange={(v) => set('fitness', v)} />
      <GradeField label="Technique" value={filters.technique} onChange={(v) => set('technique', v)} />
      {(originName || !isOpen('station', filters.station)) && (
        <RangeField label={`Distance from ${originName ?? 'the start station'}`} bounds={BOUNDS.station} value={filters.station} onChange={(v) => set('station', v)} format={km} />
      )}
      {snow === 'ready' && (
        <RangeField label={`Snow depth ${filters.wxDay ? 'on the hiking day' : 'today'}`} bounds={BOUNDS.snow} value={filters.snow} onChange={(v) => set('snow', v)} format={cm} />
      )}
      {snowOff && <LayerRow label="Snow depth" on={!isOpen('snow', filters.snow)} unavailable={snowOff} onClick={() => {}}><ChipIcon id="snow" /></LayerRow>}
      {weather !== 'off' && CONDITIONS.map((c) => (
        <LayerRow key={c.id} label={c.label} note={c.title} on={filters.weather.includes(c.id)} unavailable={weatherOff}
          onClick={() => set('weather', filters.weather.includes(c.id) ? filters.weather.filter((x) => x !== c.id) : [...filters.weather, c.id])}>
          <ChipIcon id={c.id} />
        </LayerRow>
      ))}
      {fog !== 'off' && (
        <LayerRow label="Above fog" note="Out of the fog and not overcast, on the hiking day" on={filters.fog} unavailable={fogOff} onClick={() => set('fog', !filters.fog)}>
          <ChipIcon id="fog" />
        </LayerRow>
      )}
      <LayerRow label="Favourites" note="The hikes you starred in their panel" on={filters.favourites} onClick={() => set('favourites', !filters.favourites)}>
        <StarIcon filled={filters.favourites} size={16} />
      </LayerRow>
      {(anyDone || filters.hideDone) && (
        <LayerRow label="Hide hiked" note="Without the hikes you marked as hiked" on={filters.hideDone} onClick={() => set('hideDone', !filters.hideDone)}>
          <CheckIcon filled={filters.hideDone} size={16} />
        </LayerRow>
      )}
    </>
  )
}
