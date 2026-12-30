import { expect, it } from 'vitest'
import { GUST_BANDS, gustBand, gustPixels } from './wind'

it('a gust is in the band it reaches', () => {
  expect([0, 19, 20, 39, 40, 60, 79, 80, 200].map(gustBand)).toEqual([0, 0, 1, 1, 2, 3, 3, 4, 4])
})

it('the gusts’ picture has a pixel per cell, clear under 20 km/h', () => {
  const values = Uint8Array.of(19, 20, 85)
  const pixels = [...gustPixels({ box: { west: 6, south: 45, east: 9, north: 46, width: 3, height: 1 }, speed: values, from: values, gust: values })]
  const hex = (i: number) => `#${pixels.slice(i * 4, i * 4 + 3).map((v) => v.toString(16).padStart(2, '0')).join('')}`
  expect(pixels).toHaveLength(12)
  expect(pixels.slice(0, 4)).toEqual([0, 0, 0, 0])
  expect([hex(1), hex(2)]).toEqual([GUST_BANDS[1][1], GUST_BANDS[4][1]])
  expect([pixels[7], pixels[11]]).toEqual([128, 128]) // half see-through
})
