import 'fake-indexeddb/auto'
import { describe, expect, it } from 'vitest'
import { exportPlanned, fetchPlanned, fetchPlannedHike, importPlanned, type PlannedHike } from '../data_providers/api'
import { getAll, PLANNED, put } from './store'

const hike = (name: string): Omit<PlannedHike, 'id'> => ({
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

describe('planned hikes in this browser', () => {
  it('stores, lists, exports and imports them', async () => {
    const id = Number(await put(PLANNED, hike('Eiger walk')))
    expect((await fetchPlannedHike(id)).name).toBe('Eiger walk')
    const list = await fetchPlanned()
    expect(list.features[0].properties.name).toBe('Eiger walk')
    expect(list.features[0].geometry.coordinates[0]).toEqual([7.9, 46.6]) // 2D on the map

    const file = await exportPlanned()
    expect(await importPlanned(file)).toBe(1) // added as a new hike
    expect(await getAll(PLANNED)).toHaveLength(2)
    await expect(importPlanned(new Blob(['{"x":1}']))).rejects.toThrow('Not a Walter planned hikes file')
  })
})
