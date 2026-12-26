// Made-up things for the gallery's panels (Gallery.tsx), where the bundle's own aren't loaded

import type { Closure } from '../../data_providers/geoadmin/types'
import type { PlacePick } from '../../data_providers/openstreetmap/types'
import type { Webcam, WebcamMapCollection } from '../../layers/webcams'
import type { MyHikeProperties } from '../../storage/myHikes'
import type { Part, Timeline } from '../../ui/modes/preview/timeline'
import type { Player, PlayerState } from '../../ui/modes/preview/usePreview'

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
export const HIKES: MyHikeProperties[] = [
  { id: 1, name: 'Round the lake', km: 8.4, ascent: 320, descent: 320, time_h: 2.6, updated_at: '2026-12-01T10:00:00Z' },
  { id: 2, name: 'Up to the hut', km: 6.1, ascent: 890, descent: 40, time_h: 3.1, updated_at: '2026-12-02T10:00:00Z' },
]

const HIKE: Part = { kind: 'hike', label: 'Hike', coords: [[7.9, 46.6], [8, 46.6]], times: [540, 780], modes: ['hike'], hikeM: [0, 12000], from: 540, to: 780, playFrom: 0, playTo: 60000 }
export const TIMELINE: Timeline = { day: '2026-12-26', parts: [HIKE], start: 540, end: 780, duration: 60000, hikeM: 12000 }

/** Preview's player without a map: its buttons and its bar move, nothing plays */
export function stillPlayer(): Player {
  const listeners = new Set<() => void>()
  const at = (playMs: number): PlayerState['moment'] => {
    const f = playMs / TIMELINE.duration
    return { minute: 540 + 240 * f, at: [7.9 + 0.1 * f, 46.6], part: HIKE, mode: 'hike', hikeDone: 12000 * f }
  }
  let state: PlayerState = { playMs: 20000, playing: false, speed: 1, moment: at(20000), duration: TIMELINE.duration }
  const set = (next: Partial<PlayerState>) => {
    state = { ...state, ...next }
    listeners.forEach((l) => l())
  }
  return {
    subscribe: (l) => { listeners.add(l); return () => listeners.delete(l) },
    state: () => state,
    play: () => set({ playing: true }),
    pause: () => set({ playing: false }),
    seek: (playMs) => set({ playMs, moment: at(playMs) }),
    setSpeed: (speed) => set({ speed }),
  }
}
