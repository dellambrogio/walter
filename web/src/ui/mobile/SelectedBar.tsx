// The selected hike, ride or ski trail in Weather, where it has no card: its name, its weather that day, and on to its Plan. On a phone over the day and the
// hour, in a wide window at the top of the column

import { useRef } from 'react'
import { dayFor } from '../../data_providers/meteoswiss/weather'
import type { Weather } from '../../data_providers/meteoswiss/api'
import type { PlannedWay } from '../../selection/plannedWay'
import { nextLabel } from '../../selection/useSelectedHike'
import { CloseIcon } from '../shared/CloseIcon'
import { useSheetPeek } from './useSheetPeek'
import { dayWeather, useWayWeather } from './useWayWeather'

type Props = { way: PlannedWay; day: string; weather: Weather | null; onPlan: () => void; onDrop: () => void; wide?: boolean }

export function SelectedBar({ way, day, weather, onPlan, onDrop, wide = false }: Props) {
  const ref = useRef<HTMLElement>(null)
  useSheetPeek(ref, !wide)
  const own = useWayWeather(way, weather)
  return (
    <section ref={ref} className={`m-selected${wide ? '' : ' m-card'}`} aria-label={`The selected ${way.what}`}>
      <div>
        <h2>{way.name}</h2>
        <p className="muted">{dayWeather(dayFor(own, way.id, day))}</p>
      </div>
      <button type="button" className="close pill" aria-label={`Deselect this ${way.what}`} title={`Deselect this ${way.what}`} onClick={onDrop}><CloseIcon /></button>
      <button type="button" className="m-main" onClick={onPlan}>{nextLabel(day)}</button>
    </section>
  )
}
