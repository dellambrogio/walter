// The order of the phone's list of hikes. By what the hike is, never by the day: the day is the Plan's

import type { StageSummary } from '../../data_providers/swissmobility/api'
import { isConnector } from '../search/filters'

export type HikeSort = 'views' | 'near' | 'short' | 'long'
export const SORT_NAMES: Record<HikeSort, string> = { views: 'Best views', near: 'Nearest', short: 'Shortest', long: 'Longest' }

/** views: each hike's panorama score, null until loaded; awayKm: how far it is, null when not known */
export function sortHikes(hikes: StageSummary[], sort: HikeSort, views: Record<string, number> | null, awayKm: (s: StageSummary) => number | null): StageSummary[] {
  const value = (s: StageSummary) =>
    sort === 'views' ? -(views?.[s.id] ?? -1) : sort === 'near' ? (awayKm(s) ?? Infinity) : sort === 'short' ? s.time_h : -s.time_h
  return hikes
    .map((s) => ({ s, connector: Number(isConnector(s)), value: value(s) }))
    .sort((a, b) => a.connector - b.connector || (a.value === b.value ? 0 : a.value - b.value) || a.s.route_name.localeCompare(b.s.route_name, 'de') || a.s.nr - b.s.nr)
    .map(({ s }) => s)
}
