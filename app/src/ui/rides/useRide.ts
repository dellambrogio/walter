// The cycling, mountain bike or skating route open in its panel (from the link's ride= or a click on the map), its facts
// and its line on the map.

import { useCallback, useEffect, useMemo, useState } from 'react'
import { fetchRide, type Ride, type SportCollection, type SportKind } from '../../data_providers/openstreetmap/api'
import { rideLine, type RideAt } from '../../layers/sports'
import { rideOf } from './rideText'

type Options = {
  link: URLSearchParams // the page's link as it was opened
  sports: Partial<Record<SportKind, SportCollection>> // the lines loaded so far
}

const NONE: RideAt[] = []

export function useRide({ link, sports }: Options) {
  // The one open, and every route where the map was clicked
  const [picked, setPicked] = useState<{ id: string; here: RideAt[] } | null>(() => {
    const id = link.get('ride')
    return id && rideOf(id) ? { id, here: NONE } : null
  })
  const [found, setFound] = useState<{ id: string; ride: Ride } | null>(null)
  const [failed, setFailed] = useState<{ id: string; message: string } | null>(null)
  const id = picked?.id ?? null

  useEffect(() => {
    if (!id) return
    const controller = new AbortController()
    fetchRide(id, controller.signal)
      .then((ride) => setFound({ id, ride }))
      .catch((e: Error) => e.name !== 'AbortError' && setFailed({ id, message: e.message }))
    return () => controller.abort()
  }, [id])

  const kind = rideOf(id)?.kind
  const lines = kind && sports[kind]
  const line = useMemo(() => (id && kind && lines ? rideLine(id, { [kind]: lines }) : null), [id, kind, lines])
  const open = useCallback((here: RideAt[]) => setPicked({ id: here[0].id, here }), [])
  const swap = useCallback((to: string) => setPicked((p) => p && { ...p, id: to }), [])
  const close = useCallback(() => setPicked(null), [])
  const ride = found && found.id === id ? found.ride : null
  return { id, kind, here: picked?.here ?? NONE, ride, line, error: !ride && failed && failed.id === id ? failed.message : null, open, swap, close }
}
