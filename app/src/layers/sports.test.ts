import { expect, it } from 'vitest'
import { SPORT_OVERLAYS } from './sports'

it('the cycling routes are lines of ours, first in the dock, not image tiles', () => {
  expect(SPORT_OVERLAYS.map((o) => o.id)).toEqual(['cycling', 'mtb', 'skating', 'xcski', 'sledging'])
  expect(SPORT_OVERLAYS[0].tiles).toBeUndefined()
})
