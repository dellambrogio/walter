// What the app is waiting for (its own downloads and workers, the map tiles it makes itself: the fog's and the
// shadows', the map's first view, and the tiles of the hikes and the overlays: ui/map/mapLoading.ts; not the base map's after
// its first view), for the indicator beside the search box
// (LoadingIndicator). A provider wraps the
// work it starts in track(), its answer read to the end (not only fetch(), which settles with the first bytes), with a name a hiker understands.

import { useSyncExternalStore } from 'react'

const running = new Map<number, string>() // id -> name, in the order they started
let nextId = 1
let snapshot: readonly string[] = []
const listeners = new Set<() => void>()
let notifying = false

function changed() {
  if (notifying) return
  notifying = true
  // Once per tick, never inside a render that happened to start something
  queueMicrotask(() => {
    notifying = false
    snapshot = [...running.values()]
    listeners.forEach((l) => l())
  })
}

/** Shows `name` in the indicator until `work` settles; returns `work` as it is (its rejection included). */
export function track<T>(name: string, work: Promise<T>): Promise<T> {
  const id = nextId++
  running.set(id, name)
  changed()
  const done = () => {
    running.delete(id)
    changed()
  }
  work.then(done, done)
  return work
}

/** The names of what is running, in the order they started (one per piece of work: a name can repeat) */
export const loads = (): readonly string[] => snapshot

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export const useLoading = () => useSyncExternalStore(subscribe, loads)

/** The names once each, with how many of each are running: "Photos ×2" */
export function summary(names: readonly string[]): string[] {
  const counts = new Map<string, number>()
  for (const n of names) counts.set(n, (counts.get(n) ?? 0) + 1)
  return [...counts].map(([n, c]) => (c > 1 ? `${n} ×${c}` : n))
}
