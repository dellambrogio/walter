import { describe, expect, it } from 'vitest'
import type { Peak } from '../../data_providers/openstreetmap/api'
import { fromMercator, type MercatorHeightAt } from './terrain'
import { spotPeaks, spotTiles, tilesNeeded, visiblePeaks, type Eye } from './visibility'

// Made-up terrain north of the eye at (8, 46): the ground's height by how far north a point is
const KM_LAT = 1 / 111.195 // a kilometre north, in degrees
const north = (km: number, height: number, name: string): Peak => [8, 46 + km * KM_LAT, height, name]
const terrain =
  (ground: (km: number) => number): MercatorHeightAt =>
  (x, y) =>
    ground((fromMercator(x, y)[1] - 46) / KM_LAT)

const plain = terrain(() => 500)
const ridge = terrain((km) => (km > 9.5 && km < 10.5 ? 2000 : 500)) // a 2000 m ridge 10 km north
const sea = terrain(() => 0)
const names = (seen: { index: number }[], peaks: Peak[]) => seen.map((s) => peaks[s.index][3])

describe('visible peaks', () => {
  const eye: Eye = { lon: 8, lat: 46, height: 502 }

  it('sees a peak across a plain, above level', () => {
    const peaks = [north(20, 1500, 'Hill')]
    const [seen] = visiblePeaks(eye, peaks, plain)
    expect(seen.index).toBe(0)
    expect(seen.distance).toBeCloseTo(20_000, -1)
    expect(seen.bearing).toBeCloseTo(0)
    expect(seen.angle).toBeGreaterThan(2.7)
  })

  it('hides what a ridge between covers, not what rises above it', () => {
    const peaks = [north(20, 1500, 'Behind'), north(40, 3000, 'Far behind'), north(20, 4000, 'Above'), north(5, 900, 'Before')]
    expect(names(visiblePeaks(eye, peaks, ridge), peaks)).toEqual(['Before', 'Above']) // nearest first
  })

  it('hides a far peak sunk by the curvature, not a high one', () => {
    const shore: Eye = { lon: 8, lat: 46, height: 2 }
    const peaks = [north(140, 1000, 'Sunk'), north(140, 2500, 'Tall')]
    expect(names(visiblePeaks(shore, peaks, sea), peaks)).toEqual(['Tall'])
  })

  it('leaves out peaks where you stand and beyond 150 km', () => {
    const peaks = [north(0.2, 600, 'Here'), north(160, 4000, 'Too far'), [9, 46, 4000, 'East'] as Peak]
    expect(names(visiblePeaks(eye, peaks, plain), peaks)).toEqual(['East'])
  })

  it("doesn't let missing ground hide anything", () => {
    const peaks = [north(20, 1500, 'Hill')]
    expect(visiblePeaks(eye, peaks, () => undefined)).toHaveLength(1)
  })

  it('lists the tiles the lines cross, finer near the eye', () => {
    const keys = [...tilesNeeded(eye, [north(100, 3000, 'Far')])]
    const zooms = new Set(keys.map((k) => k.split('/')[0]))
    expect(zooms).toEqual(new Set(['11', '9', '8']))
    expect(keys.length).toBeLessThan(10)
  })

  it('sees places on the ground, not those behind a ridge', () => {
    const spots = [north(20, 0, ''), north(5, 0, '')].map((p): [number, number] => [p[0], p[1]])
    expect(spotTiles(spots).every((k) => k.startsWith('11/'))).toBe(true)
    expect(visiblePeaks(eye, spotPeaks(spots, ridge), ridge).map((s) => s.index)).toEqual([1])
  })
})
