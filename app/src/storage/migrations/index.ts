// The store migrations, oldest first: each brings the data that an older Walter left in this browser up to the
// version that adds it. storage/version.ts runs the due ones at start (README.md here says how to add one).

export type Migration = {
  version: string // the version that brings it (app/package.json): it runs where the newest version used is older
  run: () => void // brings localStorage up to that version (IndexedDB has its own upgrade, in store.ts)
}

export const MIGRATIONS: Migration[] = [
  // e.g. migration_0_2_0, imported from './0.2.0'
]
