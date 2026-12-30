// The store migrations, oldest first: each brings the data that an older Walter left in this browser up to the
// version that adds it. storage/version.ts runs the due ones at start (README.md here says how to add one).

import { migration_0_2_0 } from './0.2.0'
import { migration_0_6_0 } from './0.6.0'
import { migration_0_7_5 } from './0.7.5'
import { migration_0_8_0 } from './0.8.0'
import { migration_0_8_0_reset } from './0.8.0-reset'

export type Migration = {
  version: string // the version that brings it (app/package.json): it runs where the newest version used is older
  run: () => void // brings localStorage up to that version (IndexedDB has its own upgrade, in store.ts)
}

export const MIGRATIONS: Migration[] = [
  migration_0_2_0, // the custom modes' folders by category
  migration_0_6_0, // modes renamed presets: walter.mode and walter.modes
  migration_0_7_5, // the Portal renamed Panorama: walter.portal
  migration_0_8_0, // presets renamed activities: walter.preset and walter.presets; summer and winter now hiking and winter-hiking
  migration_0_8_0_reset, // then, in the same version, a fresh start: every walter.… key deleted (My Hikes, in IndexedDB, stay)
]
