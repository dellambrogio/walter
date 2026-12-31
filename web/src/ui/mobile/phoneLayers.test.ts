import { expect, it } from 'vitest'
import { baseFor, drawnOnPhone, PHONE_BASES, phoneBase } from './phoneLayers'

it('draws the sheet’s layers and a sport’s routes, not the weather’s', () => {
  expect(drawnOnPhone(['trails', 'fog', 'cycling', 'snow', 'huts', 'toilets'])).toEqual(['trails', 'cycling', 'huts'])
})

it('the base maps: the same one is shown as chosen, in winter too', () => {
  for (const id of ['hiking', 'winter-hiking']) for (const { id: base } of PHONE_BASES) expect(phoneBase(baseFor(base, { id }))).toBe(base)
  expect(baseFor('detailed', { id: 'winter-hiking' })).toBe('color-winter')
  expect(phoneBase('winter')).toBe('map') // the desktop's
})
