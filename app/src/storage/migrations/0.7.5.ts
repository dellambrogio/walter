import type { Migration } from '.'

/** walter.portal → walter.panorama (the Portal renamed Panorama: its base map and layers); a new key already there wins */
export const migration_0_7_5: Migration = {
  version: '0.7.5',
  run: () => {
    const old = localStorage.getItem('walter.portal')
    if (old === null) return
    if (localStorage.getItem('walter.panorama') === null) localStorage.setItem('walter.panorama', old)
    localStorage.removeItem('walter.portal')
  },
}
