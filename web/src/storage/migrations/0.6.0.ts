import type { Migration } from '.'

// Modes became presets: the one in use and the visitor's own move to the presets' keys, as they were (the ids, so
// each preset's layers, walter.layers.<id>, stay theirs)
const RENAMED: [string, string][] = [
  ['walter.mode', 'walter.preset'],
  ['walter.modes', 'walter.presets'],
]

/** walter.mode → walter.preset, walter.modes → walter.presets; a new key already there wins */
export const migration_0_6_0: Migration = {
  version: '0.6.0',
  run: () => {
    for (const [from, to] of RENAMED) {
      const old = localStorage.getItem(from)
      if (old === null) continue
      if (localStorage.getItem(to) === null) localStorage.setItem(to, old)
      localStorage.removeItem(from)
    }
  },
}
