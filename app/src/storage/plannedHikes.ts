// My planned hikes: drawn on the map, kept in this browser (IndexedDB), exported and imported as a file

import { routeTrails } from '../data_providers/swisstopo/api'
import type { LonLat, TrailRoute } from '../data_providers/swisstopo/types'
import { getAll, getOne, PLANNED, put, remove } from './store'

export type PlannedHike = TrailRoute & { id: number; name: string; updated_at: string }
export type PlannedProperties = Pick<PlannedHike, 'id' | 'name' | 'km' | 'ascent' | 'descent' | 'time_h' | 'updated_at'>
export type PlannedCollection = {
  type: 'FeatureCollection'
  features: { type: 'Feature'; geometry: { type: 'LineString'; coordinates: LonLat[] }; properties: PlannedProperties }[]
}

export async function fetchPlanned(): Promise<PlannedCollection> {
  const hikes = (await getAll<PlannedHike>(PLANNED)).sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  return {
    type: 'FeatureCollection',
    features: hikes.map(({ id, name, km, ascent, descent, time_h, updated_at, geometry }) => ({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: geometry.coordinates.map(([lon, lat]) => [lon, lat] as LonLat) },
      properties: { id, name, km, ascent, descent, time_h, updated_at },
    })),
  }
}
export async function fetchPlannedHike(id: number): Promise<PlannedHike> {
  const hike = await getOne<PlannedHike>(PLANNED, id)
  if (!hike) throw new Error('Planned hike not found')
  return hike
}
/** Routes the waypoints again (the line always follows the trails) and stores the hike. */
export async function savePlanned(id: number | null, name: string, waypoints: LonLat[]): Promise<PlannedHike> {
  const route = await routeTrails(waypoints)
  const hike = { ...route, name: name.trim(), updated_at: new Date().toISOString(), ...(id === null ? {} : { id }) }
  const key = await put(PLANNED, hike)
  return { ...hike, id: Number(key) }
}
export const deletePlanned = (id: number) => remove(PLANNED, id)

/** All planned hikes as a JSON file to keep or move to another browser */
export async function exportPlanned(): Promise<Blob> {
  const hikes = await getAll<PlannedHike>(PLANNED)
  return new Blob([JSON.stringify({ walter: 'planned-hikes', version: 1, hikes }, null, 1)], { type: 'application/json' })
}
/** Adds the hikes of an exported file (as new hikes: ids are this browser's own); returns how many */
export async function importPlanned(file: Blob): Promise<number> {
  const data = JSON.parse(await file.text())
  if (data?.walter !== 'planned-hikes' || !Array.isArray(data.hikes)) throw new Error('Not a Walter planned hikes file')
  let count = 0
  for (const { id: _id, ...hike } of data.hikes as PlannedHike[]) {
    if (typeof hike.name !== 'string' || !Array.isArray(hike.waypoints) || hike.geometry?.type !== 'LineString') continue
    await put(PLANNED, hike)
    count++
  }
  return count
}
