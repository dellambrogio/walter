// The results round a place picked in the search: how far each is from it, and the list's order

import { useState } from 'react'
import type { Place } from '../../data_providers/geoadmin/api'
import { stationKm } from './trailFilters'

/** Straight line from a place to the nearest of a hike's points (its two ends), km */
export const kmFrom = ({ center: [lon, lat] }: Place, points: [lon: number, lat: number][]): number =>
  Math.min(...points.map((p) => stationKm({ lon, lat }, p)!))

/** "3 km from Grindelwald"; under a kilometre, "< 1 km" */
export const awayText = (km: number, place: Place) => `${km < 1 ? '< 1' : Math.round(km)} km from ${place.name}`

/** The list's sort: with a place picked the nearest to it first, until another sort is chosen; without the place, the
 *  one chosen before */
export function useSort<S extends string>(first: S, place: Place | null): [S | 'place', (sort: S | 'place') => void] {
  const [sort, setSort] = useState(first)
  const [otherFor, setOtherFor] = useState<string | null>(null) // the place another sort was chosen for
  return [
    place && otherFor !== place.id ? 'place' : sort,
    (next) => {
      if (next === 'place') return setOtherFor(null)
      setSort(() => next)
      setOtherFor(place?.id ?? null)
    },
  ]
}
