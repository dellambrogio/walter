import type { StageSummary } from '../../data_providers/swissmobility/api'
import { wayOuting, type PlannedWay } from '../../selection/plannedWay'
import type { Outing } from './outing'

/** The selected hike, ride or ski trail as one of the list, the way round it's selected. One that isn't among them (one of My Hikes, a ride the filters
    leave out) is told by what its plan knows */
export function selectedOuting(way: PlannedWay, listed: (StageSummary | Outing)[]): Outing {
  const found = listed.find((s) => s.id === way.id)
  if (found && !way.mine) {
    const { from_name, to_name, ascent, descent } = way.outing
    return way.back ? { ...found, ...('sport' in found && { route_name: way.name }), from_name, to_name, ascent, descent } : found
  }
  return { ...wayOuting(way).outing, what: way.mine ? 'My Hikes' : way.what[0].toUpperCase() + way.what.slice(1) }
}
