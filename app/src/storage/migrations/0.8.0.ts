import type { Migration } from '.'

// Presets became activities, and Hiking's and Winter hiking's ids summer and winter became hiking and winter-hiking:
// the one in use and the visitor's own move to the activities' keys, and each built-in one's layers to its new id
// (a custom one keeps its id, so its layers, walter.layers.<id>, stay its own)
const RENAMED: [string, string][] = [
  ['walter.preset', 'walter.activity'],
  ['walter.presets', 'walter.activities'],
  ['walter.layers', 'walter.layers.hiking'], // Hiking's, under the key from before there were modes
  ['walter.layers.winter', 'walter.layers.winter-hiking'],
]
const IDS: Record<string, string> = { summer: 'hiking', winter: 'winter-hiking' }

/** walter.preset → walter.activity (summer → hiking, winter → winter-hiking), walter.presets → walter.activities, the
 *  built-in ones' layers to their new ids; a new key already there wins */
export const migration_0_8_0: Migration = {
  version: '0.8.0',
  run: () => {
    for (const [from, to] of RENAMED) {
      const old = localStorage.getItem(from)
      if (old === null) continue
      if (localStorage.getItem(to) === null) localStorage.setItem(to, old)
      localStorage.removeItem(from)
    }
    const inUse = localStorage.getItem('walter.activity')
    if (inUse !== null && IDS[inUse]) localStorage.setItem('walter.activity', IDS[inUse])
  },
}
