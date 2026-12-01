// Deep links: the map view, the layers and the whole route in the URL hash, next to the stage and the filters
// (filters.ts), e.g. #stage=5.05&route=5&map=11.2/47.26/7.62&base=light&ov=trails,lifts&3d=1

import { cleanLayers, type LayerChoice } from '../layers/overlays'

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

/** base=light&ov=trails,lifts&3d=1; null when the link has no base map (then the browser's own choice applies) */
export function readLayers(params: URLSearchParams): LayerChoice | null {
  const base = params.get('base')
  if (base === null) return null
  const ov = params.get('ov')
  return cleanLayers({ base, overlays: ov ? ov.split(',') : [], terrain: params.get('3d') === '1' })
}

export function writeLayers(l: LayerChoice, params: URLSearchParams): void {
  params.set('base', l.base)
  params.set('ov', l.overlays.join(','))
  if (l.terrain) params.set('3d', '1')
}
