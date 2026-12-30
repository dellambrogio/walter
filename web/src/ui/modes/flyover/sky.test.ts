import { describe, expect, it } from 'vitest'
import { FOG_OVERCAST } from '../../../data_providers/meteoswiss/api'
import type { CloudsGrid, FogGrid, SnowGrid } from '../../../data_providers/meteoswiss/types'
import type { Ground } from './mountainShadows'
import { cloudMesh, stormMesh } from './cloudMesh'
import { airAt, between, cropGrid, glowAt, skyAt, stormy, withAir, type CloudDay, type FogDay } from './sky'
import { snowCover } from './snow'

const box = { west: 7, east: 9, south: 46, north: 48, width: 40, height: 40 }
const grid = (v: number): FogGrid => ({ box, step_m: 20, values: new Uint8Array(1600).fill(v) })
const at = (height: number) => ({ lon: 8, lat: 47, height })

describe("the flyover's sky", () => {
  it('blends the hours around, and holds the first and the last', () => {
    const hours = [{ hour: 9 }, { hour: 10 }, { hour: 12 }]
    expect(between(hours, 11 * 60)).toEqual({ i: 1, j: 2, f: 0.5 })
    expect(between(hours, 8 * 60)).toEqual({ i: 0, j: 0, f: 0 })
    expect(between(hours, 13 * 60)).toEqual({ i: 2, j: 2, f: 0 })
  })

  it('is hazy and grey under the top of the fog, clear above it', () => {
    const day: FogDay = [{ hour: 10, fog: grid(75), deck: null }] // its top at 1500 m
    expect(skyAt(day, 600, at(1200), at(900))).toMatchObject({ haze: 1, grey: 1 })
    expect(skyAt(day, 600, at(1900), at(1700))).toMatchObject({ haze: 0, grey: 0 })
  })

  it('has no sun under the overcast, and sees its clouds only from above', () => {
    const day: FogDay = [{ hour: 10, fog: grid(FOG_OVERCAST), deck: grid(100) }] // the clouds' top at 2000 m
    expect(skyAt(day, 600, at(1800), at(1500))).toEqual({ haze: 0, grey: 1, aboveClouds: 0 })
    expect(skyAt(day, 600, at(2800), at(2500))).toEqual({ haze: 0, grey: 0, aboveClouds: 1 })
  })

  it('shows the fog and the clouds apart', () => {
    const foggy: FogDay = [{ hour: 10, fog: grid(75), deck: null }]
    expect(skyAt(foggy, 600, at(1200), at(900), { fog: false, clouds: true })).toMatchObject({ haze: 0, grey: 0 })
    expect(skyAt(foggy, 600, at(1200), at(900), { fog: true, clouds: false })).toMatchObject({ haze: 1, grey: 1 })
    const overcast: FogDay = [{ hour: 10, fog: grid(FOG_OVERCAST), deck: grid(100) }]
    expect(skyAt(overcast, 600, at(1800), at(1500), { fog: true, clouds: false })).toMatchObject({ grey: 0, aboveClouds: 0 })
  })

  it('crops a grid by whole cells, each value in its place', () => {
    const g = grid(0)
    g.values[20 * 40 + 20] = 9
    const cut = cropGrid(g, { west: 7.9, east: 8.2, south: 46.8, north: 47.1 })
    expect(cut.values).toHaveLength(cut.box.width * cut.box.height)
    expect(cut.box.width).toBeLessThan(9)
    const [c, r] = [Math.round((8 - cut.box.west) / 0.05), Math.round((cut.box.north - 47) / 0.05)]
    expect(cut.values[r * cut.box.width + c]).toBe(9)
  })
})

describe('the snow lying', () => {
  it('is deeper on a ridge than beside it in the same cell of the forecast, and none where none is forecast', () => {
    const heights = new Float32Array(60 * 60)
    for (let r = 0; r < 60; r++) for (let c = 0; c < 60; c++) heights[r * 60 + c] = 1000 + Math.max(0, 5 - Math.abs(c - 34)) * 40 // a ridge
    const ground: Ground = { cols: 60, rows: 60, dx: 110, dy: 110, heights, west: 8, south: 47, east: 8.08, north: 47.06 }
    const snow = (v: number): SnowGrid => ({ box, step_cm: 2, values: new Uint8Array(1600).fill(v) })
    const cover = snowCover(ground, snow(4))
    expect(cover[30 * 60 + 34]).toBeGreaterThan(cover[30 * 60 + 30])
    expect(Math.max(...snowCover(ground, snow(0)))).toBe(0)
  })
})

describe('the clouds, the rain and the snowfall', () => {
  const n = 1600
  const clouds = (rain: number, snow: number, low: number): CloudsGrid => ({
    box, step_mm: 0.1, storm: 128, rain: new Uint8Array(n).fill(rain), snow: new Uint8Array(n).fill(snow), cloud: new Uint8Array(n).fill(low), low: new Uint8Array(n).fill(low),
    mid: new Uint8Array(n), high: new Uint8Array(n), base: new Float32Array(n).fill(NaN), ground: new Float32Array(n).fill(1000),
  })
  const day: CloudDay = [{ hour: 10, grid: clouds(0, 0, 0) }, { hour: 12, grid: clouds(40, 0, 100) }]

  it('come on between the hours of the forecast', () => {
    expect(airAt(day, 600, at(1000))).toEqual({ cover: 0, rain: 0, snow: 0, storm: 0 })
    expect(airAt(day, 660, at(1000)).rain).toBeCloseTo(0.5)
    expect(airAt(day, 720, at(1000))).toEqual({ cover: 1, rain: 1, snow: 0, storm: 0 })
  })

  it('take the sun and the far view, but not above the clouds, nor switched off', () => {
    const clear = { haze: 0, grey: 0, aboveClouds: 0 }
    const wet = airAt(day, 720, at(1000))
    expect(withAir(clear, wet, { clouds: true, falling: true })).toMatchObject({ grey: 1, haze: 0.45 })
    expect(withAir({ ...clear, aboveClouds: 1 }, wet, { clouds: true, falling: true })).toMatchObject({ grey: 0, haze: 0 })
    expect(withAir(clear, wet, { clouds: false, falling: false })).toEqual(clear)
  })

  it('has the low clouds over the ground, and nothing to draw in a clear sky', () => {
    const mesh = cloudMesh(clouds(0, 0, 80), [8, 47, 8.1, 47.1])
    expect(mesh.indices.length).toBeGreaterThan(0)
    expect(Math.max(...mesh.indices)).toBeLessThan(mesh.points.length / 3)
    expect(mesh.points.at(-1)).toBeCloseTo(2500) // 1500 m over it, as without a base in the forecast
    expect(cloudMesh(clouds(0, 0, 0), [8, 47, 8.1, 47.1]).indices).toHaveLength(0)
  })

  it('marks a likely thunderstorm where and when the forecast has it, and draws its clouds only there', () => {
    const storm = clouds(40, 0, 100)
    for (let i = 0; i < n; i++) if (i % 40 >= 20) storm.cloud[i] = 128 + 100 // the eastern half
    const stormDay: CloudDay = [{ hour: 10, grid: clouds(0, 0, 0) }, { hour: 12, grid: storm }]
    const [west, east] = [{ ...at(1000), lon: 7.5 }, { ...at(1000), lon: 8.5 }]
    expect(stormy(airAt(stormDay, 720, east))).toBe(true)
    expect(stormy(airAt(stormDay, 720, west))).toBe(false)
    expect(stormy(airAt(stormDay, 640, east))).toBe(false)
    expect(stormy(airAt(stormDay, 680, east))).toBe(true)
    expect(stormMesh(storm, [8, 47, 8.1, 47.1]).indices.length).toBeGreaterThan(0)
    expect(stormMesh(clouds(40, 0, 100), [8, 47, 8.1, 47.1]).indices).toHaveLength(0)
  })

  it('glows softly and seldom: never near three times a second', () => {
    const lit = Array.from({ length: 6000 }, (_, i) => glowAt(i / 100).strength)
    const starts = lit.filter((v, i) => v > 0.5 && !(lit[i - 1] > 0.5)).length
    expect(starts).toBeLessThanOrEqual(10) // in a minute
    expect(Math.max(...lit.map((v, i) => Math.abs(v - (lit[i - 1] ?? v))))).toBeLessThan(0.05) // no jump
  })
})
