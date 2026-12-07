import { describe, expect, it } from 'vitest'
import { reach, SHADOW_SIZE, shadowTile, tilesFor } from './shadowTile'

// Made-up ground: flat at 500 m, with a 2000 m high wall running north–south at Mercator x = WALL
const z = 12
const tx = 2133 // a tile in central Switzerland
const ty = 1449
const WALL = (tx + 0.5) / 2 ** z // the tile's middle column
const ground = (mx: number) => (Math.abs(mx - WALL) < 0.3 / 2 ** z / 128 ? 2500 : 500)
const alpha = (px: Uint8ClampedArray, c: number, r = 64) => px[(r * SHADOW_SIZE + c) * 4 + 3]

describe('shadowTile', () => {
  it('casts the wall’s shadow away from the sun', () => {
    const morning = shadowTile(z, tx, ty, 90, 20, (mx) => ground(mx)) // sun in the east: the shadow falls west
    expect(alpha(morning, 40)).toBeGreaterThan(0) // west of the wall: in shadow
    expect(alpha(morning, 100)).toBe(0) // east of it: in the sun
    const evening = shadowTile(z, tx, ty, 270, 20, (mx) => ground(mx))
    expect(alpha(evening, 40)).toBe(0)
    expect(alpha(evening, 100)).toBeGreaterThan(0)
  })
  it('casts longer shadows with a lower sun', () => {
    const width = (altitude: number) => {
      const px = shadowTile(z, tx, ty, 90, altitude, (mx) => ground(mx))
      return Array.from({ length: 64 }, (_, c) => alpha(px, c)).filter((a) => a > 0).length
    }
    expect(width(10)).toBeGreaterThan(width(45))
  })
  it('leaves flat ground in the sun', () => {
    expect(shadowTile(z, tx, ty, 180, 10, () => 800).some((v, i) => i % 4 === 3 && v > 0)).toBe(false)
  })
  it('asks for the terrain towards the sun, and reaches further when it is low', () => {
    expect(reach(5)).toBeGreaterThan(reach(30))
    const keys = tilesFor(z, tx, ty, 90, 10)
    expect(keys).toContain(`12/${tx}/${ty}`)
    const far = keys.filter((k) => k.startsWith('9/')).map((k) => Number(k.split('/')[1]))
    expect(Math.max(...far)).toBeGreaterThanOrEqual(Math.floor(tx / 8)) // eastwards
  })
})
