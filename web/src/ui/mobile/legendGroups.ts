// What the map's lines, colours and signs stand for, of what's on it now: the page Legend of the Layers sheet. Colours, dashes and signs are the layers' own, so
// that it says what the map draws; those of geo.admin.ch's tiles are from its legends. The weather's are in Weather.

import { SKI_ROUTES_COLOR, SNOWSHOE_ROUTES_COLOR } from '../../layers/trails'
import { carImage } from '../../layers/carSharing'
import { centreImage } from '../../layers/centres'
import { LIFT_COLOR } from '../../layers/lifts'
import { MY_HIKES_COLOR } from '../../layers/myHikes'
import { OVERLAYS } from '../../layers/overlays'
import { placeImage, PLACES } from '../../layers/places'
import { hutImage } from '../../layers/sacHuts'
import { ROUTE_LINES, SNOW_LINES, WAYS } from '../../layers/sports'
import { FAVOURITE_COLOR } from '../../layers/stages'
import { STOP_SYMBOLS, stopImage } from '../../layers/stops'
import { TRAIL_GRADES, trailStyle } from '../../layers/trailLines'
import { cameraImage, linkCameraImage } from '../../layers/webcams'
import type { Level } from '../../data_providers/swissmobility/api'
import { itemTile } from '../layers/tiles'
import type { Capability } from '../activities/activities'
import { LEVELS } from '../shared/levels'

/** dash: in line widths, as the map has it */
export type LineEntry = { name: string; color: string; dash?: number[] }
export type AreaEntry = { name: string; background: string }
export type SignEntry = { name: string; draw: () => ImageData }
/** far: drawn only from closer than the map is now */
export type Group<T> = { id: string; title: string; far: boolean; entries: T[] }
export type OnMap = { base: string; levels: readonly Level[]; overlays: readonly string[]; zoom: number; favourites: boolean; favouriteRides: readonly string[]; myHikes: boolean }

const WILDLIFE_PATH = '#139800'
const CLOSURES: LineEntry[] = [{ name: 'Closed', color: '#ff0000' }, { name: 'Way around', color: '#ffb400' }]

// The parks are hatched: cut out of their legend, which is only in German (a swatch of 18 × 12 px every 17 px)
const PARKS = 'https://api3.geo.admin.ch/static/images/legends/ch.bafu.schutzgebiete-paerke_nationaler_bedeutung_en.png'
const PARK_ZONES = [
  'Swiss National Park', 'National park, core zone', 'Regional nature park', 'Nature discovery park, core zone', 'National park, buffer zone',
  'Nature discovery park, transition zone', 'National park, zones not yet set', 'Nature discovery park, zones not yet set',
]

const area = (name: string, background: string): AreaEntry => ({ name, background })
const AREAS: Record<string, AreaEntry[]> = {
  steep: [area('30–35°', '#f2e50a'), area('35–40°', '#f46f24'), area('40–45°', '#de055b'), area('45–50°', '#c889bb'), area('over 50°', '#4b4b4b')],
  wildlife: [area('Rest zone, binding', '#ff9b8d'), area('Rest zone, recommended', '#ffe680')],
  dogs: [area('Dogs guard the herds here in summer', '#ffb300')],
  parks: PARK_ZONES.map((name, row) => area(name, `url(${PARKS}) -5px -${5 + 17 * row}px no-repeat #fff`)),
  forest: [area('Woods', '#1a6e11')],
}
/** Whether a layer has colours to look up */
export const hasColours = (id: string) => id in AREAS

const sign = (name: string, draw: () => ImageData): SignEntry => ({ name, draw })
const SIGNS: Record<string, SignEntry[]> = {
  stops: STOP_SYMBOLS.map((s) => sign(s.label, () => stopImage(s))),
  webcams: [sign('Its picture opens here', cameraImage), sign('Opens its own website', linkCameraImage)],
  huts: [sign('SAC hut', hutImage)],
  centres: [sign('Cross-country centre', centreImage)],
  carsharing: [sign('Car sharing (Mobility)', carImage)],
  ...Object.fromEntries(PLACES.map((p) => [p.id, [sign(p.label, () => placeImage(p))]])),
}
/** With several signs, so under its own name; the others are one list */
const OWN_NAME = ['stops', 'webcams']

export function legendGroups({ base, levels, overlays, zoom, favourites, favouriteRides, myHikes }: OnMap) {
  const on = (id: string) => overlays.includes(id)
  const far = (id: string) => zoom < (OVERLAYS.find((o) => o.id === id)?.minzoom ?? 0)
  const group = <T,>(id: string, entries: T[], title = itemTile(id as Capability).label): Group<T> => ({ id, title, far: far(id), entries })
  const lines: Group<LineEntry>[] = []
  const hikes: LineEntry[] = LEVELS.filter((l) => levels.includes(l.id)).map((l) => ({ name: l.label, color: l.color, dash: l.dashed ? [2, 1.5] : undefined }))
  if (hikes.length) lines.push(group('hikes', favourites ? [...hikes, { name: 'Favourite, outlined', color: FAVOURITE_COLOR }] : hikes, 'Hikes'))
  for (const l of ROUTE_LINES.filter((r) => on(r.id))) {
    lines.push(group(l.id, [
      { name: 'Paved', color: l.color },
      ...(l.ways ?? []).map((w) => ({ name: WAYS[w].label, color: l.color, dash: WAYS[w].dash })),
      ...(favouriteRides.includes(l.id) ? [{ name: 'Favourite, outlined', color: FAVOURITE_COLOR }] : []),
    ], l.label))
  }
  const snow = SNOW_LINES.filter((l) => on(l.id))
  if (snow.length) lines.push(group(snow[0].id, snow.map((l) => ({ name: l.label, color: l.color, dash: l.dash })), 'Snow trails'))
  if (on('my-hikes') && myHikes) lines.push(group('my-hikes', [{ name: 'A hike of yours', color: MY_HIKES_COLOR, dash: [2, 1] }], 'My Hikes'))
  if (on('trails')) lines.push(group('trails', TRAIL_GRADES.map((g) => ({ name: g.name, color: trailStyle(base)[g.color] }))))
  for (const id of ['closures', 'rideclosures']) if (on(id)) lines.push(group(id, CLOSURES))
  if (on('snowshoeroutes')) lines.push(group('snowshoeroutes', [{ name: 'Snowshoe tour', color: SNOWSHOE_ROUTES_COLOR }]))
  if (on('skiroutes')) lines.push(group('skiroutes', [{ name: 'Ski tour', color: SKI_ROUTES_COLOR }]))
  if (on('wildlife')) lines.push(group('wildlife', [{ name: 'Path allowed', color: WILDLIFE_PATH }, { name: 'Path with restrictions', color: WILDLIFE_PATH, dash: [2, 1] }]))
  if (on('lifts')) lines.push(group('lifts', [{ name: 'Cable car, gondola', color: LIFT_COLOR }, { name: 'Chairlift', color: LIFT_COLOR, dash: [2, 1] }]))

  const areas = Object.keys(AREAS).filter(on).map((id) => group(id, AREAS[id]))
  const signsOn = Object.keys(SIGNS).filter(on)
  const signs = signsOn.filter((id) => OWN_NAME.includes(id)).map((id) => group(id, SIGNS[id]))
  const places = signsOn.filter((id) => !OWN_NAME.includes(id))
  if (places.length) signs.push({ id: 'places', title: 'Places', far: places.every(far), entries: places.flatMap((id) => SIGNS[id]) })
  return { lines, areas, signs }
}
