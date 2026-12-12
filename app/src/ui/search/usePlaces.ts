import { useEffect, useState } from 'react'
import { searchPlaces, type Place } from '../../data_providers/geoadmin/api'

// Places named like the search, asked live from swisstopo's names as the visitor types (PlaceResults lists them)

const WAIT_MS = 250 // after the last key, so a word typed asks once

/** The places matching `text`: [] under 2 letters or when none match, null while asking */
export function usePlaces(text: string): Place[] | null {
  const query = text.trim()
  const [found, setFound] = useState<{ query: string; places: Place[] } | null>(null)
  useEffect(() => {
    if (query.length < 2) return
    const controller = new AbortController()
    const timer = setTimeout(() => {
      searchPlaces(query, controller.signal)
        .then((places) => setFound({ query, places }))
        .catch(() => controller.signal.aborted || setFound({ query, places: [] })) // unreachable: the hikes still list
    }, WAIT_MS)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])
  if (query.length < 2) return []
  return found?.query === query ? found.places : null
}
