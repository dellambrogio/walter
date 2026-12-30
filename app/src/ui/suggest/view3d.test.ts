import { expect, it, vi } from 'vitest'

vi.mock('maplibre-gl', () => ({ addProtocol: () => {} }))
const { uphill } = await import('./view3d')

it('a hike is seen from below, a flat one from the south', () => {
  const at = (x: number, y: number, h: number) => ({ at: [x, y] as [number, number], low: h, top: h + 10 })
  expect(uphill([at(0, 0, 500), at(100, 0, 600), at(200, 0, 900), at(300, 0, 1000)])).toBeCloseTo(90) // climbs to the east
  expect(uphill([at(0, 0, 1000), at(0, 100, 900), at(0, 200, 600), at(0, 300, 500)])).toBeCloseTo(180)
  expect(uphill([at(0, 0, 500), at(100, 0, 510), at(200, 0, 520), at(300, 0, 530)])).toBe(0)
})
