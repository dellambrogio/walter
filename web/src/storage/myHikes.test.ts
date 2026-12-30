import 'fake-indexeddb/auto'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { routeAlongTrails, routeTrails } from '../data_providers/swisstopo/api'
import type { LonLat, TrailRoute } from '../data_providers/swisstopo/types'
import { copyToMyHikes, deleteMyHike, fetchMyHike, fetchMyHikes, importMyHikes, saveMyHike, setMyHikeDone } from './myHikes'
import { clear, MY_HIKES_STORE } from './store'

vi.mock('../data_providers/swisstopo/api', () => ({ routeTrails: vi.fn(), routeAlongTrails: vi.fn() }))

const route = (waypoints: LonLat[], km = 4.2): TrailRoute => ({
  waypoints,
  geometry: { type: 'LineString', coordinates: waypoints.map(([lon, lat]) => [lon, lat, 1000]) },
  km,
  ascent: 200,
  descent: 0,
  time_h: 1.5,
  bbox: [7.9, 46.6, 7.95, 46.62],
  profile: { step_m: 25, elevations: [1000, 1200] },
})
const ENDS: LonLat[] = [[7.9, 46.6], [7.95, 46.62]]

beforeEach(async () => {
  await clear(MY_HIKES_STORE)
  vi.mocked(routeTrails).mockReset().mockImplementation(async (points) => route(points))
  vi.mocked(routeAlongTrails).mockReset().mockImplementation(async (line) => route(line, 9))
})

describe('saving a drawn hike', () => {
  it('gives a new one an id, and trims its name', async () => {
    const hike = await saveMyHike(null, '  Eiger walk ', ENDS)
    expect(hike).toMatchObject({ id: expect.any(Number), name: 'Eiger walk', auto_name: false, done: false, km: 4.2 })
    expect(await fetchMyHike(hike.id)).toEqual(hike)
  })

  it('changes the one there, still done, along its new points', async () => {
    const { id } = await saveMyHike(null, 'Eiger walk', ENDS)
    await setMyHikeDone(id, true)
    const moved: LonLat[] = [ENDS[0], [7.99, 46.65]]
    const changed = await saveMyHike(id, 'Longer walk', moved, true)
    expect(changed).toMatchObject({ id, name: 'Longer walk', auto_name: true, done: true, waypoints: moved })
    expect((await fetchMyHikes()).features).toHaveLength(1)
  })

  it('leaves the one there as it was when no way is found', async () => {
    const before = await saveMyHike(null, 'Eiger walk', ENDS)
    vi.mocked(routeTrails).mockRejectedValue(new Error('No path'))
    await expect(saveMyHike(before.id, 'Other', ENDS)).rejects.toThrow('No path')
    expect(await fetchMyHike(before.id)).toEqual(before)
  })
})

it('a stage copied is a new hike along its line', async () => {
  const hike = await copyToMyHikes(' Via Alpina 11 ', ENDS)
  expect(routeAlongTrails).toHaveBeenCalledWith(ENDS)
  expect(await fetchMyHike(hike.id)).toMatchObject({ name: 'Via Alpina 11', km: 9 })
})

it('a deleted hike is gone', async () => {
  const { id } = await saveMyHike(null, 'Eiger walk', ENDS)
  await deleteMyHike(id)
  await expect(fetchMyHike(id)).rejects.toThrow('Hike not found')
})

it('an import lists the last changed first, and passes over what isn’t a hike', async () => {
  const hike = (name: string, updated_at: string) => ({ ...route(ENDS), id: 1, name, updated_at })
  const hikes = [hike('Old', '2026-05-01T08:00:00Z'), hike('New', '2026-11-01T08:00:00Z'), { name: 'No line', waypoints: ENDS }, { ...hike('', ''), name: 7 }]
  const { ids, ...counts } = await importMyHikes(new Blob([JSON.stringify({ walter: 'my-hikes', version: 1, hikes })]))
  expect(counts).toEqual({ hikes: 2, done: 0 })
  expect(new Set(ids).size).toBe(2) // both had id 1 in the file
  expect((await fetchMyHikes()).features.map((f) => f.properties.name)).toEqual(['New', 'Old'])
})
