import { describe, expect, it } from 'vitest'
import { cloudDeck, DECK_FADE_M, DECK_MAX_M, fogSea, type SeaMesh } from './fogSea'
import type { FogGrid } from '../data_providers/meteoswiss/api'

/** The vertex at a point, if the mesh has one: its height and opacity */
const vertexAt = (mesh: SeaMesh, lon: number, lat: number) => {
  for (let i = 0; i < mesh.alphas.length; i++) {
    const [x, y] = [mesh.positions[3 * i] + mesh.origin[0], mesh.positions[3 * i + 1] + mesh.origin[1]]
    if (Math.abs(x - lon) < 1e-5 && Math.abs(y - lat) < 1e-5) return { z: mesh.positions[3 * i + 2], alpha: mesh.alphas[i] }
  }
  return undefined
}

describe('the sea of fog', () => {
  const box = { west: 7, south: 46, east: 7.7, north: 46.7, width: 7, height: 7 } // 0.1° cells
  const values = new Uint8Array(49)
  for (let r = 1; r <= 5; r++) for (let c = 1; c <= 5; c++) values[r * 7 + c] = 40 // a 5 × 5 block of fog, top 800 m
  values[3 * 7 + 3] = 50 // its middle at 1000 m
  values[0] = 255 // overcast: no fog surface
  const grid: FogGrid = { box, step_m: 20, values }
  const mesh = fogSea(grid, 1.2)

  it('puts a vertex at each corner of the fog, at the mean top of the cells around it', () => {
    expect(mesh.alphas.length).toBe(36) // 6 × 6 corners
    expect(mesh.indices.length).toBe(25 * 6) // two triangles per cell
    const middle = vertexAt(mesh, 7.3, 46.4)! // the north-west corner of the middle cell
    expect(middle.alpha).toBe(1)
    expect(middle.z).toBeCloseTo(((800 * 3 + 1000) / 4) * 1.2, 3)
  })

  it('fades out at the edge', () => {
    expect(vertexAt(mesh, 7.1, 46.6)!.alpha).toBe(0) // the block's corner: one foggy cell
    expect(vertexAt(mesh, 7.2, 46.6)!.alpha).toBeCloseTo(1 / 3) // its side: two
    expect(vertexAt(mesh, 7.1, 46.6)!.z).toBeCloseTo(800 * 1.2)
    expect(vertexAt(mesh, 7.0, 46.7)).toBeUndefined() // nothing outside the fog (the overcast cell)
  })

  it('draws the cloud deck at its top, and leaves out a deck too high for any summit', () => {
    const deck = new Uint8Array(49)
    for (let r = 1; r <= 5; r++) for (let c = 1; c <= 5; c++) deck[r * 7 + c] = 125 // 2500 m
    expect(vertexAt(cloudDeck({ box, step_m: 20, values: deck }, 1.2), 7.3, 46.4)!.z).toBeCloseTo(2500 * 1.2)
    // fading out towards DECK_MAX_M: half at the middle of the fade, none at the top
    for (let r = 1; r <= 5; r++) for (let c = 1; c <= 5; c++) deck[r * 7 + c] = (DECK_FADE_M + DECK_MAX_M) / 2 / 20
    expect(vertexAt(cloudDeck({ box, step_m: 20, values: deck }, 1.2), 7.3, 46.4)!.alpha).toBeCloseTo(0.5, 1)
    deck.fill(Math.ceil(DECK_MAX_M / 20) + 1)
    expect(cloudDeck({ box, step_m: 20, values: deck }, 1.2).indices.length).toBe(0)
  })

  it('stays small for a patchy surface over the whole grid', () => {
    // a checkerboard over a 300 × 200 grid: every cell at an edge; as separate quads 8 × 8 this was ~1.9 million
    const big = { west: 6, south: 46, east: 9, north: 48, width: 300, height: 200 }
    const v = new Uint8Array(300 * 200)
    for (let r = 0; r < 200; r++) for (let c = 0; c < 300; c++) if ((r + c) % 2 === 0) v[r * 300 + c] = 100
    const deck = cloudDeck({ box: big, step_m: 20, values: v }, 1.2)
    expect(deck.alphas.length).toBeLessThanOrEqual(301 * 201)
    expect(deck.indices.length).toBeLessThanOrEqual(30_000 * 6)
  })
})
