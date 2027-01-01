import { expect, it } from 'vitest'
import { BASE_MAPS } from '../../basemap/basemaps'
import { BUILT_IN, isOn, type OverlayCapability } from '../activities/activities'
import { ALL_BASES, drawnOnPhone, MORE_LAYERS, moreLayers, onOwnBase, PHONE_LAYERS, phoneBases } from './phoneLayers'

it('draws the sheet’s layers and a sport’s routes, not the weather’s', () => {
  expect(drawnOnPhone(['trails', 'fog', 'cycling', 'snow', 'huts', 'toilets', 'trees', 'forest', 'buildings'])).toEqual(['trails', 'cycling', 'huts', 'toilets', 'forest', 'buildings'])
})

it('More layers: each once, only what the activity has, and drawn', () => {
  const all: OverlayCapability[] = [...PHONE_LAYERS, ...MORE_LAYERS.flatMap((g) => g.layers)]
  expect(new Set(all).size).toBe(all.length)
  expect(drawnOnPhone(all)).toEqual(all)
  for (const activity of BUILT_IN) {
    const groups = moreLayers(activity)
    expect(groups.length).toBeGreaterThan(0)
    expect(groups.map((g) => g.title), activity.id).toEqual(expect.arrayContaining(['Food and rest', 'Places to sleep'])) // its row says “food, huts”
    for (const g of groups) {
      expect(g.layers.length).toBeGreaterThan(0)
      expect(g.layers.every((id) => isOn(activity, id))).toBe(true)
    }
  }
})

it('the base maps: each once, the winter ones only in winter', () => {
  expect(ALL_BASES.map((b) => b.id).sort()).toEqual(BASE_MAPS.map((b) => b.id).sort())
  for (const activity of BUILT_IN) {
    const { first, more } = phoneBases(activity)
    const ids = [...first, ...more].map((b) => b.id)
    expect(new Set(ids).size, activity.id).toBe(ids.length)
    expect(ids.some((id) => id.includes('winter')), activity.id).toBe(['winter-hiking', 'xcski'].includes(activity.id))
  }
  const first = (id: string) => phoneBases(BUILT_IN.find((a) => a.id === id)!).first.map((b) => b.name)
  expect(first('hiking')).toEqual(['Light', 'National map', 'Satellite'])
  expect(first('cycling')).toEqual(['Light', 'National map', 'Satellite'])
  expect(first('winter-hiking')).toEqual(['Winter', 'National map winter', 'Satellite'])
  expect(first('xcski')).toEqual(['Winter', 'National map winter', 'Satellite'])
})

it('a kept base map the activity has no more: the one it starts with', () => {
  const [hiking, , , xcski] = BUILT_IN
  expect(onOwnBase(xcski, { base: 'light' })).toEqual({ base: 'winter' })
  expect(onOwnBase(hiking, { base: 'winter' })).toEqual({ base: 'aerial' })
  expect(onOwnBase(hiking, { base: 'light' })).toEqual({ base: 'light' })
  expect(onOwnBase(hiking, null)).toBeNull()
})
