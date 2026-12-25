import { expect, it } from 'vitest'
import { lookOf } from './look'
import type { PlacePhotos } from './usePlacePhotos'

it('a viewpoint shows its panorama, or its photos once picked, if it has any', () => {
  const some = [{}] as PlacePhotos
  expect(lookOf(null, some)).toBe('panorama')
  expect(lookOf(null, null)).toBe('panorama') // still looking for photos
  expect(lookOf('photos', some)).toBe('photos')
  expect(lookOf('photos', [])).toBe('panorama')
  expect(lookOf('photos', 'failed')).toBe('panorama')
})
