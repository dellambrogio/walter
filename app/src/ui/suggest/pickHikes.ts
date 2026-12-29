// The panel Good hikes: which few of the day's best hikes it shows. By the list's own order (Best for this day), but only real outings
// nothing speaks against, and spread over the country: rather fewer than one that isn't good.

import type { StageSummary } from '../../data_providers/swissmobility/api'
import { distance, toLv95 } from '../../data_providers/swisstopo/geo'
import type { TrailStatus } from '../../data_providers/schweizmobil/api'
import { compareFit, FOGGY, type DayFit } from '../search/bestForDay'
import { isConnector } from '../search/filters'

/** Hours: shorter isn't an outing, longer not for everyone */
const SHORTEST_H = 1
const LONGEST_H = 6
/** Metres between two of them, as long as there are enough */
const APART_M = 25_000
const GREY = ['Wet', 'Snowfall', FOGGY]

const good = (s: StageSummary, fit: DayFit | undefined): fit is DayFit =>
  !!fit && fit.warning === 0 && !GREY.includes(fit.sky ?? '') && !isConnector(s) && s.time_h >= SHORTEST_H && s.time_h <= LONGEST_H

const middle = ({ bbox: [w, s, e, n] }: StageSummary) => toLv95([(w + e) / 2, (s + n) / 2])

/** The hikes that are good that day, the best first */
function goodOnes(hikes: StageSummary[], fits: Map<string, DayFit>): StageSummary[] {
  return hikes
    .flatMap((s) => {
      const fit = fits.get(s.id)
      return good(s, fit) ? [{ s, fit }] : []
    })
    .sort((a, b) => compareFit(a, b) || a.s.id.localeCompare(b.s.id))
    .map(({ s }) => s)
}

/** The first `count` of a list: no two of one route, and far apart, near ones only when there aren't enough; in the list's order */
function spread(list: StageSummary[], count: number): StageSummary[] {
  const picked = new Set<StageSummary>()
  for (const apart of [APART_M, 0]) {
    for (const s of list) {
      if (picked.size === count) break
      if (picked.has(s) || [...picked].some((p) => p.route_name === s.route_name || distance(middle(p), middle(s)) < apart)) continue
      picked.add(s)
    }
  }
  return list.filter((s) => picked.has(s))
}

/** At most `count`, the best first */
export const pickHikes = (hikes: StageSummary[], fits: Map<string, DayFit>, count: number): StageSummary[] => spread(goodOnes(hikes, fits), count)

/** Of the candidates, once their resorts were asked: never a closed one, those reported open first. A hike without a status: not known */
export function pickOpen(candidates: StageSummary[], fits: Map<string, DayFit>, status: ReadonlyMap<string, TrailStatus>, count: number): StageSummary[] {
  const list = goodOnes(candidates, fits).filter((s) => status.get(s.id) !== 'closed')
  const isOpen = (s: StageSummary) => status.get(s.id) === 'open'
  return spread([...list.filter(isOpen), ...list.filter((s) => !isOpen(s))], count)
}
