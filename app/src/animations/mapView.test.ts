import { describe, expect, it } from 'vitest'
import { mapView, type MapCamera } from './mapView'

const flat: MapCamera = { lon: 8.5, lat: 47, zoom: 12, bearing: 0, pitch: 0, elevation: 0, fov: 36.87, width: 1000, height: 800, offset: [0, 0] }
const tilted: MapCamera = { ...flat, pitch: 60, elevation: 500 }

describe('the view of the map', () => {
  it('has the centre in the middle of the screen, the padding aside', () => {
    for (const c of [flat, tilted]) expect(mapView(c).project(8.5, 47, c.elevation)).toMatchObject({ x: 500, y: 400, scale: 1 })
    expect(mapView({ ...flat, offset: [30, -20] }).project(8.5, 47, 0)).toMatchObject({ x: 530, y: 380 })
  })
  it('has north up, or where the bearing turns it', () => {
    const north = mapView(flat).project(8.5, 47.01, 0)!
    expect(north.x).toBeCloseTo(500)
    expect(north.y).toBeLessThan(400)
    const turned = mapView({ ...flat, bearing: 90 }).project(8.5, 47.01, 0)! // east up: north to the left
    expect(turned.x).toBeLessThan(500)
    expect(turned.y).toBeCloseTo(400)
  })
  it('puts what is high up higher on a tilted map, and what is far smaller', () => {
    const view = mapView(tilted)
    expect(view.project(8.5, 47, 1500)!.y).toBeLessThan(400)
    expect(view.project(8.5, 47.05, 500)!.scale).toBeLessThan(1)
    expect(view.project(8.5, 46.5, 500)).toBeNull() // behind the camera
  })
  it('hides what a ridge stands before, not what flies over it or is on its near side', () => {
    const view = mapView(tilted) // looking north
    const ridge = (_: number, lat: number) => (Math.abs(lat - 47.01) < 0.002 ? 1800 : 500)
    expect(view.hidden(8.5, 47.02, 520, ridge)).toBe(true)
    expect(view.hidden(8.5, 47.02, 4500, ridge)).toBe(false)
    expect(view.hidden(8.5, 47.0, 520, ridge)).toBe(false)
    expect(view.hidden(8.5, 47.02, 520, () => null)).toBe(false) // terrain not loaded
    expect(mapView(flat).hidden(8.5, 47.02, 520, ridge)).toBe(false) // seen from above
  })
})
