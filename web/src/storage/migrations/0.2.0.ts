import type { Migration } from '.'

// The categories as 0.2.0 brought them (then ui/modes/modes.ts CATEGORIES and CATEGORY, now ui/presets/presets.ts), kept here as they were so this
// migration does the same whatever the modes become later: the folders in order, each with its tiles in order
const FOLDERS: [string, string[]][] = [
  ['day', []],
  ['base', ['relief']],
  ['hikes', ['national', 'regional', 'local', 'handicap', 'snowshoe', 'winter']],
  ['sport', ['cycling', 'mtb', 'skating', 'xcski', 'sledging']],
  ['trails', ['trails', 'closures', 'steep', 'wildlife', 'dogs', 'parks']],
  ['mine', ['draw', 'my-hikes']],
  ['conditions', ['weather', 'fog', 'snow', 'webcams', 'look-at']],
  ['transport', ['stops', 'lifts', 'carsharing', 'bikerental']],
  ['places', ['viewpoints', 'water', 'picnic', 'shelters', 'swimming', 'sights']],
  ['stay', ['huts', 'mountainhuts', 'hotels', 'guesthouses', 'camping']],
]
const SWITCHES = ['copy', 'photos']

/** A custom mode's dock rebuilt from what it holds: its own folders gone (their names, icons and order), each tile
 *  in its category's folder. Odd data is left as it is. */
function rebuild(mode: unknown): unknown {
  if (!mode || typeof mode !== 'object' || !Array.isArray((mode as { dock?: unknown }).dock)) return mode
  const m = mode as { dock: unknown[]; capabilities?: unknown }
  const held = new Set(m.dock.flatMap((s) => (s && typeof s === 'object' && Array.isArray((s as { items?: unknown }).items) ? (s as { items: unknown[] }).items : [])))
  const dock = FOLDERS.map(([stack, tiles]) => ({ stack, items: tiles.filter((t) => held.has(t)) })).filter((s, i) => i < 2 || s.items.length)
  const switches = Array.isArray(m.capabilities) ? SWITCHES.filter((c) => (m.capabilities as unknown[]).includes(c)) : []
  return { ...m, dock, capabilities: [...dock.flatMap((s) => s.items), ...switches] }
}

/** walter.modes: the custom modes' folders made from the layers' categories, like the built-in modes' (the old
 *  Services folder split into Weather & views, Getting there and Accommodation) */
export const migration_0_2_0: Migration = {
  version: '0.2.0',
  run: () => {
    const stored = localStorage.getItem('walter.modes')
    if (stored === null) return
    let modes: unknown
    try {
      modes = JSON.parse(stored)
    } catch {
      return // broken: the loader ignores it
    }
    if (Array.isArray(modes)) localStorage.setItem('walter.modes', JSON.stringify(modes.map(rebuild)))
  },
}
