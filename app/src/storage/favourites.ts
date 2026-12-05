// Favourites: the stages starred in their panel, kept in this browser only (localStorage), as a list of stage ids.
// Every tab of the page follows a change: this one by an event, the others by the storage event.

const KEY = 'walter.favourites'
const EVENT = 'walter-favourites'

let raw: string | null = null
let cached: readonly string[] = []

/** The starred stage ids, oldest first; the same array until they change (for useSyncExternalStore) */
export function loadFavourites(): readonly string[] {
  let now: string | null = null
  try {
    now = localStorage.getItem(KEY)
  } catch {
    // storage blocked: none
  }
  if (now !== raw) {
    raw = now
    cached = parse(now)
  }
  return cached
}

/** The ids of a stored value: strings only, each once; nothing for anything else */
export function parse(value: string | null): string[] {
  try {
    const list: unknown = JSON.parse(value ?? '[]')
    return Array.isArray(list) ? [...new Set(list.filter((id): id is string => typeof id === 'string' && id !== ''))] : []
  } catch {
    return []
  }
}

function save(ids: readonly string[]): void {
  try {
    if (ids.length) localStorage.setItem(KEY, JSON.stringify(ids))
    else localStorage.removeItem(KEY)
  } catch {
    // storage blocked: the star isn't kept
  }
  window.dispatchEvent(new Event(EVENT))
}

/** Stars a stage, or takes its star away */
export function setFavourite(id: string, on: boolean): void {
  const ids = loadFavourites()
  if (ids.includes(id) === on) return
  save(on ? [...ids, id] : ids.filter((x) => x !== id))
}

/** All stars gone (Delete my data) */
export const clearFavourites = () => save([])

/** Calls `listener` whenever the favourites change, here or in another tab */
export function onFavouritesChange(listener: () => void): () => void {
  const other = (e: StorageEvent) => (e.key === KEY || e.key === null) && listener()
  window.addEventListener(EVENT, listener)
  window.addEventListener('storage', other)
  return () => {
    window.removeEventListener(EVENT, listener)
    window.removeEventListener('storage', other)
  }
}
