import { useEffect, useState } from 'react'
import type { PlacePick } from '../../data_providers/openstreetmap/api'
import { fetchPlacePhotos, type Photo } from '../../data_providers/wikimedia/api'

export type PlacePhotos = Photo[] | null | 'failed' // null: still looking

const keyOf = ({ lon, lat }: PlacePick) => `${lon},${lat}`
const found = new Map<string, Photo[]>() // so the panel and the full screen don't each ask for them

/** A place's photos from Wikimedia Commons; `off`: not asked for now */
export function usePlacePhotos(pick: PlacePick, off = false): PlacePhotos {
  const { lon, lat } = pick
  const file = pick.place.commons
  const key = keyOf(pick)
  const [answer, setAnswer] = useState<{ key: string; photos: Photo[] | 'failed' } | null>(null)
  useEffect(() => {
    if (off || found.has(key)) return
    const controller = new AbortController()
    fetchPlacePhotos([lon, lat], file, controller.signal)
      .then((photos) => {
        found.set(key, photos)
        setAnswer({ key, photos })
      })
      .catch((e: Error) => e.name !== 'AbortError' && setAnswer({ key, photos: 'failed' }))
    return () => controller.abort()
  }, [key, lon, lat, file, off])
  return found.get(key) ?? (answer?.key === key ? answer.photos : null)
}
