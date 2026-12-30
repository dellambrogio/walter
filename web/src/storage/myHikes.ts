// My Hikes: drawn on the map, kept in this browser (IndexedDB), exported and imported as a file

import { routeAlongTrails, routeTrails } from '../data_providers/swisstopo/api'
import type { LonLat, TrailRoute } from '../data_providers/swisstopo/types'
import { keepStorage } from './persist'
import { addDone, loadDone } from './done'
import { stageIds } from './stageMarks'
import { addStopPicks, loadStopPicks, stopPicks } from './stopPicks'
import { getAll, getOne, MY_HIKES_STORE, put, remove } from './store'

export type MyHike = TrailRoute & { id: number; name: string; auto_name?: boolean; done?: boolean; updated_at: string } // auto_name: named after its ends, not by hand; done: marked as done in its panel
export type MyHikeProperties = Pick<MyHike, 'id' | 'name' | 'km' | 'ascent' | 'descent' | 'time_h' | 'done' | 'updated_at'>
export type MyHikeCollection = {
  type: 'FeatureCollection'
  features: { type: 'Feature'; geometry: { type: 'LineString'; coordinates: LonLat[] }; properties: MyHikeProperties }[]
}

export async function fetchMyHikes(): Promise<MyHikeCollection> {
  const hikes = (await getAll<MyHike>(MY_HIKES_STORE)).sort((a, b) => b.updated_at.localeCompare(a.updated_at))
  return {
    type: 'FeatureCollection',
    features: hikes.map(({ id, name, km, ascent, descent, time_h, done, updated_at, geometry }) => ({
      type: 'Feature',
      geometry: { type: 'LineString', coordinates: geometry.coordinates.map(([lon, lat]) => [lon, lat] as LonLat) },
      properties: { id, name, km, ascent, descent, time_h, done: done === true, updated_at },
    })),
  }
}
export async function fetchMyHike(id: number): Promise<MyHike> {
  const hike = await getOne<MyHike>(MY_HIKES_STORE, id)
  if (!hike) throw new Error('Hike not found')
  return hike
}
/** Routes the waypoints again (the line always follows the trails) and stores the hike. */
export async function saveMyHike(id: number | null, name: string, waypoints: LonLat[], autoName = false): Promise<MyHike> {
  const route = await routeTrails(waypoints)
  const done = id !== null && (await getOne<MyHike>(MY_HIKES_STORE, id))?.done === true // still done once it's changed
  const hike = { ...route, name: name.trim(), auto_name: autoName, done, updated_at: new Date().toISOString(), ...(id === null ? {} : { id }) }
  const key = await put(MY_HIKES_STORE, hike)
  void keepStorage()
  return { ...hike, id: Number(key) }
}
/** A new hike on the trails along a line (a SchweizMobil stage, to change as one's own) */
export async function copyToMyHikes(name: string, line: LonLat[]): Promise<MyHike> {
  const route = await routeAlongTrails(line)
  const hike = { ...route, name: name.trim(), auto_name: false, updated_at: new Date().toISOString() }
  const key = await put(MY_HIKES_STORE, hike)
  void keepStorage()
  return { ...hike, id: Number(key) }
}
/** Marks a hike as done, or takes the mark away; not a change to the hike: it keeps its date, and its place in the list */
export async function setMyHikeDone(id: number, done: boolean): Promise<void> {
  await put(MY_HIKES_STORE, { ...(await fetchMyHike(id)), done })
}
export const deleteMyHike = (id: number) => remove(MY_HIKES_STORE, id)

/** All My Hikes, the stages done and the stops picked, as a JSON file to keep or move to another browser */
export async function exportMyHikes(): Promise<Blob> {
  const hikes = await getAll<MyHike>(MY_HIKES_STORE)
  return new Blob([JSON.stringify({ walter: 'my-hikes', version: 1, hikes, done: loadDone(), stops: loadStopPicks() }, null, 1)], { type: 'application/json' })
}
/** Adds the hikes of an exported file (as new hikes: ids are this browser's own) and its stages done and stops picked (none in
 *  an older file) to those here; returns how many of each were new, and the hikes' ids */
export async function importMyHikes(file: Blob): Promise<{ hikes: number; done: number; ids: number[] }> {
  const data = JSON.parse(await file.text())
  if (data?.walter !== 'my-hikes' || !Array.isArray(data.hikes)) throw new Error('Not a Walter My Hikes file')
  const ids: number[] = [] // the new ones, here
  for (const { id: _id, ...hike } of data.hikes as MyHike[]) {
    if (typeof hike.name !== 'string' || !Array.isArray(hike.waypoints) || hike.geometry?.type !== 'LineString') continue
    ids.push(Number(await put(MY_HIKES_STORE, hike)))
  }
  if (ids.length) void keepStorage()
  addStopPicks(stopPicks(data.stops))
  return { hikes: ids.length, done: addDone(stageIds(data.done)), ids }
}
