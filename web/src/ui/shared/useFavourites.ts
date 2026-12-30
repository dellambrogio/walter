import { useMemo, useSyncExternalStore } from 'react'
import { loadFavourites, onFavouritesChange } from '../../storage/favourites'

/** The starred stage ids (storage/favourites.ts), kept up to date, as a set */
export function useFavourites(): ReadonlySet<string> {
  const ids = useSyncExternalStore(onFavouritesChange, loadFavourites)
  return useMemo(() => new Set(ids), [ids])
}
