// The cycling, mountain bike or skating route open in its panel (from the link's ride= or a click on the map), or the stage
// of it, its facts and its line on the map.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchRide, type Ride, type RideAlong, type SportCollection, type SportKind } from '../../data_providers/openstreetmap/api'
import { rideLine, type OpenRide, type RideAt, type RideLine } from '../../layers/sports'
import { rideOf, ridden, stageNear } from './rideText'
import { canSwap, swapRide } from './swapRide'

type Options = {
  link: URLSearchParams // the page's link as it was opened
  sports: Partial<Record<SportKind, SportCollection>> // the lines loaded so far
  onFocus: (box: [west: number, south: number, east: number, north: number]) => void // the map to a stage picked in the panel
}

type Point = [lon: number, lat: number]

const NONE: RideAt[] = []

export function useRide({ link, sports, onFocus }: Options) {
  // The one open, every route where the map was clicked, and where: its stage there is the one that opens
  const [picked, setPicked] = useState<{ id: string; here: RideAt[]; at: Point | null; back?: boolean } | null>(() => {
    const id = link.get('ride')
    return id && rideOf(id) ? { id, here: NONE, at: null, back: link.get('rev') === '1' } : null
  })
  const [found, setFound] = useState<{ id: string; ride: Ride } | null>(null)
  const [failed, setFailed] = useState<{ id: string; message: string } | null>(null)
  const id = picked ? rideOf(picked.id)!.route : null // the route

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    fetchRide(id, controller.signal)
      .then((ride) => setFound({ id, ride }))
      .catch((e: Error) => e.name !== 'AbortError' && setFailed({ id, message: e.message }))
    return () => controller.abort()
  }, [id])

  const kind = rideOf(id)?.kind
  const own = found && found.id === id ? found.ride : null
  const asked = picked && rideOf(picked.id)!.stage
  const at = picked?.at ?? null
  const ownStage = useMemo(() => {
    if (!own?.stages) return null
    return asked !== null ? (own.stages.find((s) => s.nr === asked) ?? null) : at && stageNear(own.stages, at)
  }, [own, asked, at])
  // From its end to its start, where it can be
  const back = !!picked?.back && !!own && canSwap(own, ownStage)
  const [ride, stage] = useMemo(() => (own && back ? swapRide(own, ownStage) : [own, ownStage]), [own, ownStage, back])
  const lines = kind && sports[kind]
  const finding = !ride && !!at // its stage isn't known yet: nothing outlined rather than the whole route for a moment
  const line = useMemo((): RideLine | null => {
    if (stage) return { type: 'MultiLineString', coordinates: [stage.line] }
    return id && kind && lines && !finding ? rideLine(id, { [kind]: lines }) : null
  }, [id, kind, lines, stage, finding])
  const onMap = useMemo((): OpenRide | null => (kind ? { kind, line, ridden: finding || !ride ? [] : stage ? ridden(stage) : (ride.stages ?? [ride]).flatMap(ridden) } : null), [kind, line, finding, ride, stage])
  const open = useCallback((here: RideAt[], point: Point) => setPicked({ id: here[0].id, here, at: point }), [])
  /** One picked elsewhere than on the map (the good rides), by its id: a route or a stage */
  const openId = useCallback((to: string, back = false) => setPicked({ id: to, here: NONE, at: null, back }), [])
  const turn = useCallback(() => setPicked((p) => p && { ...p, back: !p.back }), [])
  /** Another route where the map was clicked */
  const swap = useCallback((to: string) => setPicked((p) => p && { ...p, id: to, back: false }), [])
  /** A stage of the open one, by its number, or the whole route (null): no longer where the map was clicked */
  const goTo = useCallback(
    (nr: number | null) => {
      const way: RideAlong | null | undefined = nr === null ? ride : ride?.stages?.find((s) => s.nr === nr)
      if (!id || !way) return
      setPicked((p) => p && { id: nr === null ? id : `${id}.${nr}`, here: NONE, at: null })
      const [lons, lats] = [way.line.map((c) => c[0]), way.line.map((c) => c[1])]
      onFocus([Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)])
    },
    [id, ride, onFocus],
  )
  const close = useCallback(() => setPicked(null), [])
  return {
    route: id, id: id && (stage ? `${id}.${stage.nr}` : id), stage, back, kind, here: picked?.here ?? NONE, ride, line, onMap,
    error: !ride && failed && failed.id === id ? failed.message : null, open, openId, swap, turn, goTo, close,
  }
}
