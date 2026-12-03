import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { exportMyHikes, fetchMyHikes, fetchMyHike, importMyHikes, type MyHike } from './myHikes'
import { getAll, MY_HIKES_STORE, put } from './store'

const hike = (name: string): Omit<MyHike, 'id'> => ({
  name,
  updated_at: '1969-07-20T20:17:00Z',
  waypoints: [[7.9, 46.6], [7.95, 46.62]],
  geometry: { type: 'LineString', coordinates: [[7.9, 46.6, 1000], [7.95, 46.62, 1200]] },
  km: 4.2,
  ascent: 200,
  descent: 0,
  time_h: 1.5,
  bbox: [7.9, 46.6, 7.95, 46.62],
  profile: { step_m: 25, elevations: [1000, 1200] },
})

describe('My Hikes in this browser', () => {
  it('stores, lists, exports and imports them', async () => {
    const id = Number(await put(MY_HIKES_STORE, hike('Eiger walk')))
    expect((await fetchMyHike(id)).name).toBe('Eiger walk')
    const list = await fetchMyHikes()
    expect(list.features[0].properties.name).toBe('Eiger walk')
    expect(list.features[0].geometry.coordinates[0]).toEqual([7.9, 46.6]) // 2D on the map

    const file = await exportMyHikes()
    expect(await importMyHikes(file)).toBe(1) // added as a new hike
    expect(await getAll(MY_HIKES_STORE)).toHaveLength(2)
    await expect(importMyHikes(new Blob(['{"x":1}']))).rejects.toThrow('Not a Walter My Hikes file')
  })
})
