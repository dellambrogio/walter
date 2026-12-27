import { describe, expect, it } from 'vitest'
import { BUILT_IN } from '../ui/activities/activities'
import { BASE_MAPS, orderedBaseMaps } from './basemaps'

const ids = (start?: string) => {
  const { main, more } = orderedBaseMaps(start)
  return { main: main.map((b) => b.id), more: more.map((b) => b.id) }
}

describe('orderedBaseMaps', () => {
  it('puts the three that suit the season first', () => {
    expect(ids('aerial').main).toEqual(['aerial', 'light', 'color'])
    expect(ids('winter').main).toEqual(['winter', 'aerial', 'color-winter'])
    expect(ids().main).toEqual(['aerial', 'light', 'color'])
  })
  it('has every base map once', () => {
    for (const start of ['aerial', 'winter']) {
      const { main, more } = ids(start)
      expect([...main, ...more].sort()).toEqual(BASE_MAPS.map((b) => b.id).sort())
    }
  })
  it('starts every built-in activity on its first', () => {
    for (const a of BUILT_IN) expect(ids(a.baseMap).main[0], a.id).toBe(a.baseMap)
  })
})
