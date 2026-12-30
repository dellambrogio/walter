// The filter presets the visitor saved, kept in this browser (localStorage), in the order they were saved. A preset's
// filters are kept as the link's params (km=5-15&fit=easy), read back by the same code: what a link can't say, a
// preset can't either.

export type PresetFor = 'hikes' | 'trails' | 'rides' // the hikes' filters, the ski trails' and sledge runs', or the cycling, mountain bike and skating routes'
export type SavedPreset = { for: PresetFor; name: string; filters: string }

export const MAX_PRESET_NAME = 30
const KEY = 'walter.presets'
const EVENT = 'walter-presets'
const NONE: readonly SavedPreset[] = []
let raw: string | null = null
let cached = NONE

const isPreset = (p: unknown): p is SavedPreset => {
  if (typeof p !== 'object' || p === null) return false
  const { for: what, name, filters } = p as Record<string, unknown>
  return (what === 'hikes' || what === 'trails' || what === 'rides') && typeof name === 'string' && name !== '' && typeof filters === 'string'
}

/** The same name whatever its capitals and the spaces around it */
export const sameName = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

/** The presets; the same array until they change (for useSyncExternalStore) */
export function loadPresets(): readonly SavedPreset[] {
  let now: string | null = null
  try {
    now = localStorage.getItem(KEY)
  } catch {
    // storage blocked: none
  }
  if (now !== raw) {
    raw = now
    try {
      const value: unknown = JSON.parse(now ?? '[]')
      cached = Array.isArray(value) ? value.filter(isPreset) : NONE
    } catch {
      cached = NONE
    }
  }
  return cached
}

function store(presets: SavedPreset[]): boolean {
  try {
    if (presets.length) localStorage.setItem(KEY, JSON.stringify(presets))
    else localStorage.removeItem(KEY)
  } catch {
    return false // storage blocked or full
  }
  window.dispatchEvent(new Event(EVENT))
  return true
}

const is = (p: SavedPreset, what: PresetFor, name: string) => p.for === what && sameName(p.name, name)

/** Saves a preset, in the place of the one with its name if there is one; false when the browser didn't keep it */
export function savePreset(preset: SavedPreset): boolean {
  const kept = { ...preset, name: preset.name.trim().slice(0, MAX_PRESET_NAME) }
  const all = loadPresets()
  const old = all.some((p) => is(p, kept.for, kept.name))
  return store(old ? all.map((p) => (is(p, kept.for, kept.name) ? kept : p)) : [...all, kept])
}

export const removePreset = (what: PresetFor, name: string): boolean => store(loadPresets().filter((p) => !is(p, what, name)))

/** Calls `listener` whenever they change, here or in another tab */
export function onPresetsChange(listener: () => void): () => void {
  const other = (e: StorageEvent) => (e.key === KEY || e.key === null) && listener()
  window.addEventListener(EVENT, listener)
  window.addEventListener('storage', other)
  return () => {
    window.removeEventListener(EVENT, listener)
    window.removeEventListener('storage', other)
  }
}
