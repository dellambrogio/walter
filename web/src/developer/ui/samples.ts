// Made-up things for the gallery's cards (Gallery.tsx), where the bundle's own aren't loaded

import type { Closure } from '../../data_providers/geoadmin/types'
import type { PlacePick } from '../../data_providers/openstreetmap/types'
import type { Webcam, WebcamMapCollection } from '../../layers/webcams'
import type { XcCentre } from '../../data_providers/myswitzerland/types'
import type { PlacedMyHike } from '../../ui/mobile/HikesPage'

export const PLACE: PlacePick = {
  kind: 'mountainhuts',
  place: { name: 'Example hut', height_m: 2230, detail: 'Mountain hut, 40 beds', url: 'https://example.org/', description: 'A made-up hut, to show the panel.' },
  lon: 7.94, lat: 46.61,
}
const plain = (colour: string) => `data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='360'%3E%3Cpath fill='%23${colour}' d='M0 0h640v360H0z'/%3E%3C/svg%3E`
export const SKY = plain('a9cbe6')
/** Its picture a plain colour: a real camera's belongs to others */
export const WEBCAM: Webcam = { source: 'crawl', id: 'ui-example', name: 'Example webcam', height_m: null, cam: null, image: SKY, page: 'https://example.org/', host: 'example.org' }
/** One each way from the first, each a colour of its own: the same picture would be the same camera */
const AROUND: [name: string, lon: number, lat: number, colour: string][] = [['north', 7.95, 46.95, 'b9d3c0'], ['east', 8.6, 46.65, 'd9cdb4'], ['south', 7.9, 46.2, 'c3bfe0'], ['west', 7.2, 46.6, 'dcbcbc']]
export const WEBCAMS: WebcamMapCollection = {
  type: 'FeatureCollection',
  features: [{ webcam: WEBCAM, lon: 7.94, lat: 46.61 }, ...AROUND.map(([to, lon, lat, colour]) => ({ webcam: { ...WEBCAM, id: `ui-${to}`, name: `Example ${to}`, image: plain(colour) }, lon, lat }))]
    .map(({ webcam, lon, lat }) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [lon, lat] }, properties: webcam })),
}
export const CLOSURES: Closure[] = [
  { kind: 'closure', title: 'Example gorge', reason: 'Rockfall', duration: 'until further notice', description: 'The path is closed between the two bridges.', provider: 'Example', url: null, file: null },
  { kind: 'detour', title: 'Example ridge', reason: 'Construction work', duration: null, description: 'Signposted detour, 20 minutes longer.', provider: 'Example', url: null, file: null },
]
export const HIKES: PlacedMyHike[] = [
  { id: 1, name: 'Round the lake', km: 8.4, ascent: 320, descent: 320, time_h: 2.6, updated_at: '2026-12-01T10:00:00Z', bbox: [7.9, 46.5, 7.95, 46.55] },
  { id: 2, name: 'Up to the hut', km: 6.1, ascent: 890, descent: 40, time_h: 3.1, updated_at: '2026-12-02T10:00:00Z', bbox: [8.6, 46.6, 8.65, 46.66] },
]
export const CENTRE: XcCentre = { id: 'ui-example', name: 'Example ski centre', point: [7.94, 46.61], trails: [], routes: [], rental: ['Example rental'], services: ['food', 'toilets', 'parking'], stop: { name: 'Example, village', walk_min: 6 }, website: 'https://example.org/' }
