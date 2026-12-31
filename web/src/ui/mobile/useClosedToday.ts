import { closureReasons } from '../route/dayCheck'
import { useClosuresOnWay } from '../route/closedWay'
import type { LonLat } from '../../data_providers/swisstopo/geo'
import { todayIso } from '../shared/dates'

/** What's closed on a hike today, and that in a word for Good to know */
export function useClosedToday(line: LonLat[], onSnow = false) {
  const closures = useClosuresOnWay(line, todayIso())
  const closed = Array.isArray(closures) ? closureReasons(closures, onSnow) : []
  return { closed, says: closures === null ? 'checking…' : closures === 'failed' ? 'couldn’t be checked' : closed.length ? 'see above' : 'none known today' }
}
