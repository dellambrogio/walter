// Deep links: the map view, the layers and the whole route in the URL hash, next to the stage and the filters
// (filters.ts), e.g. #stage=5.05&route=5&map=11.2/47.26/7.62&base=light&ov=trails,lifts&3d=1

import type { LonLat } from '../../data_providers/swisstopo/api'
import { cleanLayers, type LayerChoice } from '../../layers/overlays'

/** Where the map looks: centre, zoom, and in 3D its turn and tilt */
export type Camera = { lon: number; lat: number; zoom: number; bearing: number; pitch: number }

const round = (v: number, digits: number) => Number(v.toFixed(digits))

/** map=zoom/lat/lon[/bearing/pitch], as on openstreetmap.org; null if missing or not a number */
export function readCamera(params: URLSearchParams): Camera | null {
  const [zoom, lat, lon, bearing = 0, pitch = 0] = (params.get('map') ?? '').split('/').map(Number)
  if (![zoom, lat, lon, bearing, pitch].every(Number.isFinite)) return null
  if (zoom < 0 || zoom > 22 || Math.abs(lat) > 85 || Math.abs(lon) > 180) return null
  return { lon, lat, zoom, bearing, pitch: Math.min(Math.max(pitch, 0), 85) }
}

export function writeCamera(c: Camera, params: URLSearchParams): void {
  // 5 decimals is about 1 m; bearing and tilt only when the map is turned or tilted
  const parts = [round(c.zoom, 2), round(c.lat, 5), round(c.lon, 5)]
  const bearing = Math.round(c.bearing)
  const pitch = Math.round(c.pitch)
  if (bearing || pitch) parts.push(bearing, pitch)
  params.set('map', parts.join('/'))
}

/** base=light&ov=trails,lifts&3d=1&routes=0 (the activity's routes not drawn); null when the link has neither a base map nor layers (then the browser's own choice applies).
 *  usualBase: for a link with only the layers, or with a base map there is no more */
export function readLayers(params: URLSearchParams, usualBase: string): LayerChoice | null {
  const ov = params.get('ov')
  const layers = { overlays: ov ? ov.split(',') : [], terrain: params.get('3d') === '1', ...(params.get('routes') === '0' && { hideRoutes: true as const }) }
  return cleanLayers({ ...layers, base: params.get('base') ?? undefined }) ?? (ov === null ? null : cleanLayers({ ...layers, base: usualBase }))
}

export function writeLayers(l: LayerChoice, params: URLSearchParams): void {
  params.set('base', l.base)
  params.set('ov', l.overlays.join(','))
  if (l.terrain) params.set('3d', '1')
  if (l.hideRoutes) params.set('routes', '0')
}

/** A shared hike: its waypoints (the line is routed again from them) and its name when it was given one */
export type SharedHike = { name: string | null; waypoints: LonLat[] }

/** hike=lon,lat/lon,lat/…&name=…; null without at least two good points */
export function readHike(params: URLSearchParams): SharedHike | null {
  const waypoints = (params.get('hike') ?? '').split('/').map((p) => p.split(',').map((v) => (v.trim() ? Number(v) : NaN)))
  if (waypoints.length < 2 || !waypoints.every((p) => p.length === 2 && p.every(Number.isFinite))) return null
  if (!waypoints.every(([lon, lat]) => Math.abs(lon) <= 180 && Math.abs(lat) <= 85)) return null
  return { name: params.get('name')?.trim() || null, waypoints: waypoints as LonLat[] }
}

/** The hike as a link's params; the link opens it in Walter, e.g. #hike=7.98,46.62/8.01,46.6&name=Eiger+walk */
export function writeHike({ name, waypoints }: SharedHike, params: URLSearchParams): void {
  params.set('hike', waypoints.map(([lon, lat]) => `${round(lon, 5)},${round(lat, 5)}`).join('/'))
  if (name?.trim()) params.set('name', name.trim())
}

/** An address of Walter's as others can open it: in the iPhone app the page's own is walter://heywalter.ch/ (ios/App/SiteHandler.swift) */
export const siteLink = (href: string): string => href.replace(/^walter:/, 'https:')

/** The link that opens this hike in Walter */
export function hikeLink(hike: SharedHike): string {
  const params = new URLSearchParams()
  writeHike(hike, params)
  const hash = params.toString().replaceAll('%2C', ',').replaceAll('%2F', '/')
  return `${siteLink(window.location.href.split(/[?#]/)[0])}#${hash}`
}

// The history entries the app writes carry a mark, so a popstate can tell Back / Forward between them from a link
// typed or pasted into the address bar of the open tab (a new entry of the browser's, no state): that one is
// loaded like a fresh page, which reads the whole hash.
const MARK = 'walter'

/** The state of a history entry the app writes: the one it had, marked as the app's */
export const ownState = (state: unknown, extra: Record<string, unknown> = {}) => ({ ...(isRecord(state) ? state : {}), ...extra, [MARK]: true })

/** Whether a popstate's state is an entry the app wrote (Back / Forward) rather than a link opened in the tab */
export const isOwnState = (state: unknown) => isRecord(state) && state[MARK] === true

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null
