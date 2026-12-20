# Store migrations

When a new version of Walter keeps something in localStorage differently (a key renamed, a value in a new
shape, something no longer kept), a migration brings the data an older version left in the browser up to date,
so nobody loses their settings, activities or layers.

Each browser keeps the newest version it ran (`walter.version`). At start, `../version.ts` runs, oldest first,
every migration newer than that and up to the app's version, then keeps the app's version. None run on a first
visit (nothing to migrate); a browser with data from before versions were kept counts as `0.0.0`.

## Adding one

1. Bump `version` in `app/package.json` (e.g. to `0.2.0`).
2. Add a file named after it, e.g. `0.2.0.ts`:

   ```ts
   import type { Migration } from '.'

   /** walter.lunch: minutes as a number instead of "45m" */
   export const migration_0_2_0: Migration = {
     version: '0.2.0',
     run: () => {
       const old = localStorage.getItem('walter.lunch')
       if (old?.endsWith('m')) localStorage.setItem('walter.lunch', old.slice(0, -1))
     },
   }
   ```

3. Add it at the end of `MIGRATIONS` in `index.ts`.
4. Test it in `<version>.test.ts`: data as the older version left it, then as it should be.

## Rules

- **Safe to run twice.** If a migration throws, or the version can't be saved, it runs again next time.
- **Never throws on odd data**: data that's broken or from a hand edit is left alone (the loaders ignore it).
- **Only localStorage.** IndexedDB (My Hikes, photos, caches) has its own upgrade in `../store.ts`
  (`onupgradeneeded`, with its own version number).
- **Never deleted.** Someone may come back after a year: all the migrations since then run, in order.
