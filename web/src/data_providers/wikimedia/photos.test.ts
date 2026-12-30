import { describe, expect, it } from 'vitest'
import type { Photo } from './types'
import { MAX_PHOTOS, metres, plain, spread, toPhoto } from './photos'

const photo = (position: number, distance_m: number): Photo => ({
  title: 't', thumb: '', large: '', page: '', lon: 0, lat: 0, author: 'a', licence: 'CC0', licence_url: null, description: '', position, distance_m,
})

describe('photos', () => {
  it('strips Commons HTML', () => {
    expect(plain('<a href="//commons.wikimedia.org/wiki/User:X">Jane &amp; Joe</a>\n')).toBe('Jane & Joe')
    expect(plain('Caf&#233; &#x41;')).toBe('Café A')
  })

  it('spreads along the stage and prefers photos near the trail', () => {
    const picked = spread(Array.from({ length: 100 }, (_, i) => photo(i / 100, i % 7)))
    expect(picked).toHaveLength(MAX_PHOTOS)
    expect(picked.map((p) => p.position)).toEqual([...picked.map((p) => p.position)].sort((a, b) => a - b))
  })

  it('keeps only photographs with a licence and coordinates', () => {
    const page = {
      title: 'File:Alp.jpg',
      coordinates: [{ lat: 46.9, lon: 9.0 }],
      imageinfo: [
        {
          mime: 'image/jpeg',
          thumburl: 'https://upload.wikimedia.org/x/800px-Alp.jpg',
          descriptionurl: 'https://commons.wikimedia.org/wiki/File:Alp.jpg',
          extmetadata: { LicenseShortName: { value: 'CC BY-SA 4.0' }, Artist: { value: '<b>Jane</b>' } },
        },
      ],
    }
    const p = toPhoto(page)
    expect([p?.title, p?.author, p?.large.endsWith('/1600px-Alp.jpg')]).toEqual(['Alp', 'Jane', true])
    expect(toPhoto({ ...page, imageinfo: [{ ...page.imageinfo[0], mime: 'image/tiff' }] })).toBeNull()
    expect(toPhoto({ ...page, coordinates: undefined })).toBeNull()
  })
})

describe('metres', () => {
  it('measures short distances on the ground', () => {
    expect(metres([8.56757, 47.77404], [8.56757, 47.77404])).toBe(0)
    expect(Math.round(metres([8.56757, 47.77404], [8.56757, 47.77494]))).toBe(100) // 0.0009° north
    expect(Math.round(metres([8.56757, 47.77404], [8.56891, 47.77404]))).toBe(100) // 0.00134° east at 47.8° N
  })
})
