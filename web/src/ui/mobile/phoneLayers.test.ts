import { expect, it } from 'vitest'
import { drawnOnPhone } from './phoneLayers'

it('draws the sheet’s layers and a sport’s routes, not the weather’s', () => {
  expect(drawnOnPhone(['trails', 'fog', 'cycling', 'snow', 'huts', 'toilets'])).toEqual(['trails', 'cycling', 'huts'])
})
