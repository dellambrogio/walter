// What the app is waiting for (its own downloads and workers, the map tiles it makes itself: the fog's and the
// shadows', the map's first view, and the tiles of the hikes and the overlays: ui/map/mapLoading.ts; not the base map's after
// its first view), by name. Nothing on the screen shows it now. A provider wraps the
// work it starts in track(), its answer read to the end (not only fetch(), which settles with the first bytes), with a name a hiker understands.


const running = new Map<number, string>() // id -> name, in the order they started
let nextId = 1
let snapshot: readonly string[] = []
let notifying = false

function changed() {
  if (notifying) return
  notifying = true
  // Once per tick
  queueMicrotask(() => {
    notifying = false
    snapshot = [...running.values()]
  })
}

/** Lists `name` until `work` settles; returns `work` as it is (its rejection included). */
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
