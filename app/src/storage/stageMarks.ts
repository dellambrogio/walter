// The stages the visitor marked, one list per kind of mark (favourites.ts, done.ts), kept in this browser only
// (localStorage) as a list of stage ids. Every tab of the page follows a change: this one by an event, the others by
// the storage event.

/** The ids of a stored value: strings only, each once; nothing for anything else */
export function parse(value: string | null): string[] {
  try {
    return stageIds(JSON.parse(value ?? '[]'))
  } catch {
    return []
  }
}

/** The ids in a list from outside (stored, or an imported file) */
export function stageIds(list: unknown): string[] {
  return Array.isArray(list) ? [...new Set(list.filter((id): id is string => typeof id === 'string' && id !== ''))] : []
}

export function stageMarks(key: string) {
  const event = key.replace('.', '-')
  let raw: string | null = null
  let cached: readonly string[] = []

  /** The marked stage ids, oldest first; the same array until they change (for useSyncExternalStore) */
  const load = (): readonly string[] => {
    let now: string | null = null
    try {
      now = localStorage.getItem(key)
    } catch {
      // storage blocked: none
    }
    if (now !== raw) {
      raw = now
      cached = parse(now)
    }
    return cached
  }
  const save = (ids: readonly string[]): void => {
    try {
      if (ids.length) localStorage.setItem(key, JSON.stringify(ids))
      else localStorage.removeItem(key)
    } catch {
      // storage blocked: the mark isn't kept
    }
    window.dispatchEvent(new Event(event))
  }
  /** Marks a stage, or takes its mark away */
  const set = (id: string, on: boolean): void => {
    const ids = load()
    if (ids.includes(id) === on) return
    save(on ? [...ids, id] : ids.filter((x) => x !== id))
  }
  /** Marks these too; returns how many weren't yet */
  const add = (more: readonly string[]): number => {
    const ids = load()
    const all = [...new Set([...ids, ...more])]
    if (all.length > ids.length) save(all)
    return all.length - ids.length
  }
  /** Calls `listener` whenever the marks change, here or in another tab */
  const onChange = (listener: () => void): (() => void) => {
    const other = (e: StorageEvent) => (e.key === key || e.key === null) && listener()
    window.addEventListener(event, listener)
    window.addEventListener('storage', other)
    return () => {
      window.removeEventListener(event, listener)
      window.removeEventListener('storage', other)
    }
  }
  return { load, set, add, onChange }
}
