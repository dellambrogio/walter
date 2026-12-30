import 'fake-indexeddb/auto'
import { describe, expect, it, vi } from 'vitest'
import { exportMyHikes, fetchMyHikes, fetchMyHike, importMyHikes, setMyHikeDone, type MyHike } from './myHikes'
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
    expect(await importMyHikes(file)).toEqual({ hikes: 1, done: 0, ids: [expect.any(Number)] }) // added as a new hike
    expect(await getAll(MY_HIKES_STORE)).toHaveLength(2)
    await expect(importMyHikes(new Blob(['{"x":1}']))).rejects.toThrow('Not a Walter My Hikes file')
  })

  it('marks one as done, and takes the mark along', async () => {
    const id = Number(await put(MY_HIKES_STORE, hike('Done walk')))
    const listed = async () => (await fetchMyHikes()).features.map((f) => f.properties).filter((p) => p.name === 'Done walk')
    expect((await listed()).map((p) => p.done)).toEqual([false])
    await setMyHikeDone(id, true)
    expect(await fetchMyHike(id)).toEqual({ ...hike('Done walk'), id, done: true }) // its date too
    await importMyHikes(await exportMyHikes())
    expect((await listed()).map((p) => p.done)).toEqual([true, true])
    await setMyHikeDone(id, false)
    expect((await listed()).find((p) => p.id === id)!.done).toBe(false)
  })

  it('takes the stages done along, added to those there', async () => {
    const kept = new Map([['walter.done', '["1.02"]']])
    vi.stubGlobal('localStorage', { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) })
    vi.stubGlobal('window', new EventTarget())
    const file = await exportMyHikes()
    expect(JSON.parse(await file.text()).done).toEqual(['1.02'])
    kept.set('walter.done', '["38.16"]') // another browser's
    expect((await importMyHikes(file)).done).toBe(1)
    expect(JSON.parse(kept.get('walter.done')!)).toEqual(['38.16', '1.02'])
    expect((await importMyHikes(new Blob(['{"walter":"my-hikes","version":1,"hikes":[]}']))).done).toBe(0) // an older file
    vi.unstubAllGlobals()
  })
})
