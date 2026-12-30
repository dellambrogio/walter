// The cycling, mountain bike and skating routes in an activity that lists them: their rows, the filters, and which routes stay on the map.

import { useEffect, useMemo, useState } from 'react'
import type { RideKind, SportCollection, SportKind } from '../../data_providers/openstreetmap/api'
import type { BBox } from '../../data_providers/swisstopo/api'
import { fetchRideWays, type RidesFile } from '../../data_providers/ways'
import { rideOf } from '../rides/rideText'
import { matchesRide, readRideParams, type RideFilters } from './rideFilters'
import { findRides, listRides } from './rideList'

type Options = {
  link: URLSearchParams // the page's link as it was opened
  on: boolean // the activity lists routes
  kinds: RideKind[] // those on the map, or all the activity's with none on
  text: string // the search
  origin: { lon: number; lat: number } | null // the start station
  view: BBox | null // the map's area, for "Map area only"
  inViewOnly: boolean
  favourites: ReadonlySet<string>
  done: ReadonlySet<string>
  sports: Partial<Record<SportKind, SportCollection>> // the routes' lines, loaded so far
}

const REDRAW_MS = 250 // after a slider's last move: the lines are some MB
const RETRY_MS = 30_000

const overlaps = (a: BBox, b: BBox) => a[0] <= b[2] && a[2] >= b[0] && a[1] <= b[3] && a[3] >= b[1]

export function useRideSearch({ link, on, kinds, text, origin, view, inViewOnly, favourites, done, sports }: Options) {
  const [filters, setFilters] = useState<RideFilters>(() => readRideParams(link))
  const [file, setFile] = useState<{ found: RidesFile | null; now: number } | null>(null) // found null: not in the bundle, or not reachable
  useEffect(() => {
    if (!on || file?.found) return
    let live = true
    const ask = () => void fetchRideWays().then((found) => live && setFile({ found, now: Date.now() }))
    const timer = window.setTimeout(ask, file ? RETRY_MS : 0)
    return () => {
      live = false
      window.clearTimeout(timer)
    }
  }, [on, file])

  const kindsKey = kinds.join(',') // the array is another at each render
  const all = useMemo(() => (on && file?.found ? listRides(file.found, kindsKey.split(',') as RideKind[], origin, file.now) : null), [on, file, kindsKey, origin])
  const kept = useMemo(() => {
    if (!all) return null
    // a kind picked that isn't on the map (a link's) doesn't empty the list: the kinds shown
    const shown = kindsKey.split(',') as RideKind[]
    const f = filters.kinds.some((k) => shown.includes(k)) ? filters : { ...filters, kinds: shown }
    return all.filter((r) => matchesRide(f, r, favourites, done))
  }, [all, kindsKey, filters, favourites, done])
  const results = useMemo(() => kept && findRides(kept, text), [kept, text])
  const listed = useMemo(() => (results && inViewOnly && view ? results.filter((r) => overlaps(r.bbox, view)) : results), [results, inViewOnly, view])
  const known = useMemo(() => !!all?.some((r) => r.paved !== undefined), [all])

  // The map: the routes with a ride that passes the filters; all of them with none set (null)
  const wanted = all && kept && kept.length < all.length ? [...new Set(kept.map((r) => rideOf(r.id)!.route))].join(',') : null
  const [routes, setRoutes] = useState(wanted)
  useEffect(() => {
    const timer = window.setTimeout(() => setRoutes(wanted), REDRAW_MS)
    return () => window.clearTimeout(timer)
  }, [wanted])
  const onMap = useMemo(() => (routes === null ? sports : keepRoutes(sports, new Set(routes.split(',')))), [sports, routes])

  /** The filters' rides, whatever the words: for the good rides */
  const ids = useMemo(() => kept && new Set(kept.map((r) => r.id)), [kept])
  return { filters, setFilters, all, results, listed, ids, known, failed: file?.found === null, onMap }
}

/** The lines with one of these routes ("cycling.1") on them; the other sports' as they are */
export function keepRoutes(sports: Options['sports'], routes: ReadonlySet<string>): Options['sports'] {
  const kept = { ...sports }
  for (const kind of ['cycling', 'mtb', 'skating'] as const) {
    const lines = sports[kind]
    if (lines) kept[kind] = { ...lines, features: lines.features.filter((f) => f.properties.routes?.split('\n').some((r) => routes.has(`${kind}.${r.split(' ')[0]}`))) }
  }
  return kept
}
