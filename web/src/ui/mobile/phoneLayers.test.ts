import { expect, it } from 'vitest'
import { BASE_MAPS } from '../../basemap/basemaps'
import { BUILT_IN, isOn, type OverlayCapability } from '../activities/activities'
import { drawnOnPhone, MORE_BASES, MORE_LAYERS, moreLayers, PHONE_BASES, PHONE_LAYERS } from './phoneLayers'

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

it('the base maps: each once, none left out', () => {
  expect([...PHONE_BASES, ...MORE_BASES].map((b) => b.id).sort()).toEqual(BASE_MAPS.map((b) => b.id).sort())
})
