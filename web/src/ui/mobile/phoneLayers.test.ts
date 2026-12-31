import { expect, it } from 'vitest'
import { BUILT_IN, isOn, type OverlayCapability } from '../activities/activities'
import { baseFor, drawnOnPhone, MORE_LAYERS, moreLayers, PHONE_BASES, PHONE_LAYERS, phoneBase } from './phoneLayers'

it('draws the sheet’s layers and a sport’s routes, not the weather’s', () => {
  expect(drawnOnPhone(['trails', 'fog', 'cycling', 'snow', 'huts', 'toilets', 'trees'])).toEqual(['trails', 'cycling', 'huts', 'toilets'])
})

it('More layers: each once, only what the activity has, and drawn', () => {
  const all: OverlayCapability[] = [...PHONE_LAYERS, ...MORE_LAYERS.flatMap((g) => g.layers)]
  expect(new Set(all).size).toBe(all.length)
  expect(drawnOnPhone(all)).toEqual(all)
  for (const activity of BUILT_IN) {
    const groups = moreLayers(activity)
    expect(groups.length).toBeGreaterThan(0)
    for (const g of groups) {
      expect(g.layers.length).toBeGreaterThan(0)
      expect(g.layers.every((id) => isOn(activity, id))).toBe(true)
    }
  }
})

it('the base maps: the same one is shown as chosen, in winter too', () => {
  for (const id of ['hiking', 'winter-hiking']) for (const { id: base } of PHONE_BASES) expect(phoneBase(baseFor(base, { id }))).toBe(base)
  expect(baseFor('detailed', { id: 'winter-hiking' })).toBe('color-winter')
  expect(phoneBase('winter')).toBe('map') // the desktop's
})
