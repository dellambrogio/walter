// What the map can show, of all the layers

import { CANTONS } from '../../basemap/basemaps'
import { BUILDINGS_ID } from '../../layers/buildings'
import { isOn, type Activity, type OverlayCapability } from '../activities/activities'

/** The common ones, always in its Layers sheet, in this order: those the activity has */
export const PHONE_LAYERS = ['stops', 'webcams', 'viewpoints', 'lifts', 'trails', 'centres', 'skirental'] as const satisfies readonly OverlayCapability[]
/** The first group of More layers, in every activity: with the switch for its own routes (LayersSheet.tsx) */
export const ACTIVITY_DETAILS = 'Activity details'
/** The last group of More layers, with the 3D buildings and the canton borders too (LayersSheet.tsx) */
export const MAP_DETAILS = 'Map details'
/** The others, behind More layers there: what a hiker may look for, by what it's for. The weather's aren't here (Plan's matter), nor the specialist ones (tree types, vegetation height) */
export const MORE_LAYERS = [
  { title: ACTIVITY_DETAILS, layers: ['snowshoeroutes', 'skiroutes'] },
  { title: 'Closures and restrictions', layers: ['closures', 'rideclosures', 'steep', 'wildlife', 'dogs'] },
  { title: 'Food and rest', layers: ['restaurants', 'water', 'picnic', 'shelters', 'toilets'] },
  { title: 'Places to sleep', layers: ['huts', 'mountainhuts', 'hotels', 'guesthouses', 'camping'] },
  { title: 'To see and do', layers: ['sights', 'swimming', 'parks'] },
  { title: 'Getting around', layers: ['carsharing', 'bikerental'] },
  { title: MAP_DETAILS, layers: ['forest'] },
] as const satisfies readonly { title: string; layers: readonly OverlayCapability[] }[]
export type MoreLayer = (typeof MORE_LAYERS)[number]['layers'][number]

/** Of those, the ones an activity has in the sheet too, after the common ones */
const ALSO_FIRST: Record<string, MoreLayer[]> = { 'winter-hiking': ['steep'], cycling: ['bikerental'] }

/** Never in the sheet, also when they're on: only behind More layers */
export const ONLY_MORE: readonly MoreLayer[] = ['rideclosures', 'snowshoeroutes', 'skiroutes']

/** The activity's layers always in the sheet, in order */
export const firstLayers = (activity: Activity): ((typeof PHONE_LAYERS)[number] | MoreLayer)[] =>
  [...PHONE_LAYERS, ...(ALSO_FIRST[activity.id] ?? [])].filter((id) => isOn(activity, id))

/** The others the activity has, a group left with none dropped */
export const moreLayers = (activity: Activity): { title: string; layers: MoreLayer[] }[] =>
  MORE_LAYERS.map((g) => ({ title: g.title, layers: g.layers.filter((id) => isOn(activity, id) && !ALSO_FIRST[activity.id]?.includes(id)) })).filter((g) => g.layers.length > 0)

// Always as the activity has them: a sport's own routes, drawn unless they're hidden (LayerChoice.hideRoutes)
const SPORT_ROUTES = ['cycling', 'mtb', 'skating', 'xcski', 'sledging'] as const satisfies readonly OverlayCapability[]
const OWN = [...SPORT_ROUTES, 'my-hikes'] as const satisfies readonly OverlayCapability[]
const DRAWN = new Set<string>([...PHONE_LAYERS, ...MORE_LAYERS.flatMap((g) => g.layers), ...OWN, CANTONS, BUILDINGS_ID])

/** Of the layers on, those it draws: one left on in the other version (the fog, the snow) has no switch to turn it off here */
export const drawnOnPhone = <T extends string>(overlays: T[]): T[] => overlays.filter((o) => DRAWN.has(o))

/** With the activity's routes hidden: the layers left on */
export const withoutRoutes = (overlays: readonly string[]): string[] => overlays.filter((o) => !(SPORT_ROUTES as readonly string[]).includes(o))

/** What the switch for the activity's own routes is called, in Activity details */
const ROUTE_NAMES: Record<string, string> = { hiking: 'Hiking routes', 'winter-hiking': 'Winter trails', cycling: 'Cycling routes', xcski: 'Ski trails' }
export const routesName = (activity: Activity): string => ROUTE_NAMES[activity.id] ?? 'Routes'

const BASE_NAMES = { light: 'Light', winter: 'Winter', aerial: 'Satellite', color: 'National map', 'color-winter': 'National map' }
export type Base = { id: string; name: string }
const named = (ids: (keyof typeof BASE_NAMES)[]): Base[] => ids.map((id) => ({ id, name: BASE_NAMES[id] }))

/** All of them: one from a link or kept from before has its tile too, where the activity doesn't offer it */
export const ALL_BASES = named(['light', 'winter', 'aerial', 'color', 'color-winter'])

const SUMMER = named(['light', 'color', 'aerial'])
const WINTER = named(['light', 'color-winter', 'aerial'])
const IN_SNOW = ['winter-hiking', 'xcski']

/** The base maps the activity offers, in order */
export const phoneBases = (activity: Activity): Base[] => (IN_SNOW.includes(activity.id) ? WINTER : SUMMER)

/** A choice kept from when the activity had other base maps: on the one it starts with */
export const onOwnBase = <T extends { base: string }>(activity: Activity, choice: T | null): T | null => {
  const bases = phoneBases(activity)
  return choice && !bases.some((b) => b.id === choice.base) ? { ...choice, base: activity.baseMap ?? bases[0].id } : choice
}
