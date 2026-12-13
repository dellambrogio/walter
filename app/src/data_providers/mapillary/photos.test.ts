import { describe, expect, it } from 'vitest'
import type { StreetPhoto } from './types'
import { MAX_PHOTOS, nearest, spread, toStreetPhoto, turn, type Image } from './photos'
import { toLv95, toWgs84 } from '../swisstopo/geo'

// A trail going north for 1 km, then east for 1 km (LV95)
const line: [number, number][] = [[2600000, 1200000], [2600000, 1201000], [2601000, 1201000]]
const at = (e: number, n: number) => toWgs84([e, n])
const image = (over: Partial<Image>): Image => ({
  id: '1', captured_at: Date.UTC(2024, 6, 1), compass_angle: 0, geometry: { coordinates: at(2600005, 1200500) }, thumb_1024_url: 'https://x/1024', thumb_2048_url: 'https://x/2048', creator: { username: 'jane' }, ...over,
})
const photo = (position: number, taken: string): StreetPhoto => ({
  id: taken + position, thumb: '', large: '', page: '', lon: 0, lat: 0, bearing: 0, taken, author: 'a', position, distance_m: 0,
})

describe('street photos', () => {
  it('knows which way the trail goes where a point is nearest', () => {
    const a = nearest([2600010, 1200250], line)
    expect(a.distance).toBeCloseTo(10)
    expect(a.position).toBeCloseTo(0.125)
    expect(a.heading).toBeCloseTo(0)
    expect(nearest([2600500, 1201020], line).heading).toBeCloseTo(90)
  })

  it('measures turns across north', () => {
    expect(turn(350, 10)).toBe(20)
    expect(turn(90, 270)).toBe(180)
    expect(turn(45, 45)).toBe(0)
  })

  it('keeps a photo on the trail looking along it, credited and placed', () => {
    const p = toStreetPhoto(image({ compass_angle: 20 }), line)!
    expect(p).toMatchObject({ id: '1', bearing: 20, taken: '2024-07-01', author: 'jane', large: 'https://x/2048', distance_m: 5 })
    expect(p.position).toBeCloseTo(0.25)
    expect(p.page).toBe('https://www.mapillary.com/app/?pKey=1&focus=photo')
  })

  it("prefers Mapillary's corrected position and direction", () => {
    // the camera's GPS and compass say on the northward leg looking south; corrected: on the eastward leg, looking east
    const p = toStreetPhoto(image({ compass_angle: 180, computed_compass_angle: 80, computed_geometry: { coordinates: at(2600500, 1201002) } }), line)!
    expect(p.bearing).toBe(80)
    expect(toLv95([p.lon, p.lat])[0]).toBeCloseTo(2600500, -1)
    expect(p.position).toBeCloseTo(0.75)
  })

  it('drops photos off the trail, looking away or across it, panoramas and those without an image', () => {
    expect(toStreetPhoto(image({ geometry: { coordinates: at(2600050, 1200500) } }), line)).toBeNull() // 50 m off
    expect(toStreetPhoto(image({ compass_angle: 180 }), line)).toBeNull() // looking back
    expect(toStreetPhoto(image({ compass_angle: 90 }), line)).toBeNull() // across
    expect(toStreetPhoto(image({ is_pano: true }), line)).toBeNull()
    expect(toStreetPhoto(image({ thumb_1024_url: undefined }), line)).toBeNull()
  })

  it('keeps one photo per stretch, the newest, start to end', () => {
    const picked = spread([photo(0.51, '2019-01-01'), photo(0.52, '2024-01-01'), photo(0.1, '2020-01-01'), ...Array.from({ length: 40 }, (_, i) => photo(i / 40, '2018-01-01'))])
    expect(picked).toHaveLength(MAX_PHOTOS)
    expect(picked.map((p) => p.position)).toEqual([...picked.map((p) => p.position)].sort((a, b) => a - b))
    expect(picked.find((p) => p.position >= 0.5 && p.position < 7 / 12)?.taken).toBe('2024-01-01')
  })
})
