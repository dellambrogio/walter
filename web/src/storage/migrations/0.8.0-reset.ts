import type { Migration } from '.'

/**
 * A fresh start after the many changes up to 0.8.0 (run after 0.8.0's renames, in the same version) (activities, their layers and defaults, colours): every
 * walter.… key in localStorage deleted, so a returning visitor starts as on a first visit (the Welcome, each
 * activity's default layers). Other apps' keys on the same origin stay; IndexedDB (My Hikes, photos, the cache)
 * isn't localStorage and stays too. The Welcome is due again (walter.onboarding, ../onboarding.ts), as on a first
 * visit; walter.version is saved again after the migrations run (../version.ts).
 */
export const migration_0_8_0_reset: Migration = {
  version: '0.8.0',
  run: () => {
    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k !== null && k.startsWith('walter.')) keys.push(k)
    }
    for (const k of keys) localStorage.removeItem(k)
    localStorage.setItem('walter.onboarding', 'due')
  },
}
