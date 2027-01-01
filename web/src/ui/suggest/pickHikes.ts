// Plan's suggestions: which few of the day's best hikes it shows. By their order for the day (bestForDay.ts), but only real outings
// nothing speaks against, and spread over the country: rather fewer than one that isn't good. On a day without any, the best of the rest,
// under a warning. The same for rides and ski trails, told as hikes (outing.ts).

import { distance, toLv95 } from '../../data_providers/swisstopo/geo'
import type { TrailStatus } from '../../data_providers/schweizmobil/api'
import { compareFit, FOGGY, type DayFit } from '../search/bestForDay'
import { isConnector } from '../search/filters'
import type { Outing } from './outing'

/** Hours: shorter isn't an outing, longer not for everyone */
const SHORTEST_H = 1
const LONGEST_H = 6
/** Metres between two of them, as long as there are enough */
const APART_M = 25_000
const GREY = ['Wet', 'Snowfall', FOGGY]

export const isOuting = (s: Outing) => !isConnector(s) && s.time_h >= SHORTEST_H && s.time_h <= LONGEST_H
const good = (s: Outing, fit: DayFit | undefined): fit is DayFit => !!fit && fit.warning === 0 && !GREY.includes(fit.sky ?? '') && isOuting(s)

const middle = ({ bbox: [w, s, e, n] }: Outing) => toLv95([(w + e) / 2, (s + n) / 2])

/** The hikes that are good that day, the best first */
function goodOnes(hikes: Outing[], fits: Map<string, DayFit>): Outing[] {
  return hikes
    .flatMap((s) => {
      const fit = fits.get(s.id)
      return good(s, fit) ? [{ s, fit }] : []
    })
    .sort((a, b) => compareFit(a, b) || a.s.id.localeCompare(b.s.id))
    .map(({ s }) => s)
}

/** The outings that something speaks against, in the list's order: the hikes for a day without a good one */
function otherOnes(hikes: Outing[], fits: Map<string, DayFit>): { s: Outing; fit: DayFit }[] {
  return hikes
    .flatMap((s) => {
      const fit = fits.get(s.id)
      return fit && isOuting(s) && !good(s, fit) ? [{ s, fit }] : []
    })
    .sort((a, b) => compareFit(a, b) || a.s.id.localeCompare(b.s.id))
}

/** The first `count` of a list: no two of one route, and far apart, near ones only when there aren't enough; in the list's order.
 *  Of several lists, the next one only when those before haven't enough */
export function spread(lists: Outing[][], count: number): Outing[] {
  const picked = new Set<Outing>()
  for (const list of lists) {
    for (const apart of [APART_M, 0]) {
      for (const s of list) {
        if (picked.size === count) break
        if (picked.has(s) || [...picked].some((p) => p.route_name === s.route_name || distance(middle(p), middle(s)) < apart)) continue
        picked.add(s)
      }
    }
  }
  return lists.flatMap((list) => list.filter((s) => picked.has(s)))
}

/** One far away never goes before a near one with a lesser warning */
const spreadOthers = (others: { s: Outing; fit: DayFit }[], count: number) =>
  spread([0, 1, 2].map((warning) => others.filter(({ fit }) => fit.warning === warning).map(({ s }) => s)), count)

/** Those to ask whether they're open: at most `count` good ones, the best first, and `others` more for when none of them is */
export const pickHikes = (hikes: Outing[], fits: Map<string, DayFit>, count: number, others = 0): Outing[] =>
  [...spread([goodOnes(hikes, fits)], count), ...spreadOthers(otherOnes(hikes, fits), others)]

/** bad: no hike is good that day, and these are only the best of the rest */
export type Picked = { hikes: Outing[]; bad: boolean }

/** Of the candidates, once their resorts were asked: never a closed one, those reported open first. A hike without a status: not known.
 *  Without a good one, the best of the rest, one fewer: the warning has the first card's place */
export function pickOpen(candidates: Outing[], fits: Map<string, DayFit>, status: ReadonlyMap<string, TrailStatus>, count: number): Picked {
  const notClosed = candidates.filter((s) => status.get(s.id) !== 'closed')
  const list = goodOnes(notClosed, fits)
  const isOpen = (s: Outing) => status.get(s.id) === 'open'
  if (list.length) return { hikes: spread([[...list.filter(isOpen), ...list.filter((s) => !isOpen(s))]], count), bad: false }
  return { hikes: spreadOthers(otherOnes(notClosed, fits), count - 1), bad: true }
}

/** What speaks against the day's hikes, in words, the most common first */
export function against(hikes: Outing[], fits: Map<string, DayFit>): string[] {
  const found = new Map<string, number>()
  for (const s of hikes) {
    const fit = fits.get(s.id)
    if (!fit || !isOuting(s)) continue
    const wet = fit.sky === 'Wet' || fit.sky === 'Snowfall'
    for (const what of [wet && 'rain or snowfall', fit.sky === FOGGY && 'fog or low cloud', fit.warning > 0 && 'warnings on the way']) {
      if (what) found.set(what, (found.get(what) ?? 0) + 1)
    }
  }
  return [...found].sort((a, b) => b[1] - a[1]).map(([what]) => what)
}
