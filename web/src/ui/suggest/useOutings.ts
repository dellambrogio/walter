// What Plan's suggestions are chosen from in the activity: its hikes, its ski trails and sledge runs, or its cycling, mountain bike
// and skating routes (a long one's stages), each with its rough way and the forecast there.

import { useEffect, useMemo, useState } from 'react'
import { fetchLinesWeather, type Weather } from '../../data_providers/meteoswiss/api'
import type { RideKind } from '../../data_providers/openstreetmap/api'
import type { StageSummary } from '../../data_providers/swissmobility/api'
import type { LonLat } from '../../data_providers/swisstopo/geo'
import { fetchRideWays, fetchWays, type RidesFile, type StageWay, type WaysFile } from '../../data_providers/ways'
import { rideOf } from '../rides/rideText'
import type { ListedTrail } from '../trails/trailText'
import { fetchPieces, rideOuting, trailOuting, trailWay, weatherLineOf, type Outing, type Suggests } from './outing'

type Options = {
  suggests: Suggests
  hikes: StageSummary[] | null // those of the activity and the filters; null while loading
  trails: ListedTrail[] | null
  rideKinds: RideKind[] // the routes on the map
  rideIds: ReadonlySet<string> | null // the rides the filters keep; null: not known (yet)
  weather: Weather | null // the hikes'
  origin: { lon: number; lat: number } | null
}

const NEVER_OLD = '9999-12-31'

/** outings: null while loading; own: the ways, for the day's tests, when they aren't hikes; failed: they can't be loaded */
export function useOutings({ suggests, hikes, trails, rideKinds, rideIds, weather, origin }: Options): { outings: Outing[] | null; ways: WaysFile | null; own?: WaysFile; weather: Weather | null; failed: boolean } {
  const [stageWays, setStageWays] = useState<WaysFile | null>(null)
  const [rides, setRides] = useState<RidesFile | null | undefined>(undefined) // null: not in the bundle, or not reachable
  useEffect(() => {
    let live = true
    if (suggests === 'hikes') fetchWays().then((file) => live && setStageWays(file))
    if (suggests === 'rides') fetchRideWays().then((file) => live && setRides(file))
    return () => {
      live = false
    }
  }, [suggests])

  const kinds = rideKinds.join(',') // the array is another at each render
  const sport = useMemo((): { outings: Outing[]; ways: WaysFile } | null => {
    if (suggests === 'rides' && rides) {
      const outings = Object.entries(rides.rides).flatMap(([id, row]) => (kinds.split(',').includes(rideOf(id)?.kind ?? '-') && (!rideIds || rideIds.has(id)) ? (rideOuting(id, row, origin) ?? []) : []))
      return { outings, ways: { retrieved: rides.retrieved, stages: rides.rides } }
    }
    if (suggests === 'trails' && trails) {
      const stages = Object.fromEntries(trails.flatMap((t): [string, StageWay][] => { const way = trailWay(t); return way ? [[t.id, way]] : [] }))
      // no closures are known of a ski trail, the card says so: none are "not checked"
      return { outings: trails.map(trailOuting), ways: { retrieved: NEVER_OLD, stages } }
    }
    return null
  }, [suggests, rides, trails, kinds, rideIds, origin])

  const [found, setFound] = useState<{ of: WaysFile; weather: Weather } | null>(null)
  const ways = sport?.ways
  useEffect(() => {
    if (!ways) return
    let live = true
    const lines = new Map(Object.entries(ways.stages).map(([id, way]) => [id, weatherLineOf(way)]))
    fetchLinesWeather(lines).then((w) => live && setFound({ of: ways, weather: w }), () => {}) // optional, like the hikes'
    return () => {
      live = false
    }
  }, [ways])

  if (suggests === 'hikes') return { outings: hikes, ways: stageWays, weather, failed: false }
  return { outings: sport?.outings ?? null, ways: ways ?? null, own: ways, weather: found && found.of === ways ? found.weather : null, failed: suggests === 'rides' && rides === null }
}

const NO_PIECES: ReadonlyMap<string, LonLat[][]> = new Map()

/** The rides' and ski trails' own lines, for the cards' maps, as they come; the hikes' rough ways are enough */
export function usePieces(picked: Outing[] | null): ReadonlyMap<string, LonLat[][]> {
  const [pieces, setPieces] = useState(NO_PIECES)
  useEffect(() => {
    const controller = new AbortController()
    for (const s of picked ?? []) {
      if (!s.sport) continue
      fetchPieces(s, controller.signal).then((line) => !controller.signal.aborted && setPieces((p) => new Map(p).set(s.id, line)), () => {}) // without it: the map alone
    }
    return () => controller.abort()
  }, [picked])
  return pieces
}
