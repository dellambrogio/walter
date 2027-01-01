// What the map can show, of all the layers

import { CANTONS } from '../../basemap/basemaps'
import { BUILDINGS_ID } from '../../layers/buildings'
import { isOn, type Activity, type OverlayCapability } from '../activities/activities'

/** The common ones, always in its Layers sheet */
export const PHONE_LAYERS = ['trails', 'closures', 'viewpoints', 'webcams', 'stops'] as const satisfies readonly OverlayCapability[]
/** The others, behind More layers there: what a hiker may look for, by what it's for. The weather's aren't here (Plan's matter), nor the specialist ones (tree types, vegetation height) */
export const MORE_LAYERS = [
  { title: 'Skiing', layers: ['centres', 'skirental'] },
  { title: 'Nature', layers: ['steep', 'wildlife', 'dogs', 'parks', 'forest'] },
  { title: 'Food and rest', layers: ['restaurants', 'water', 'picnic', 'shelters', 'toilets'] },
  { title: 'To see and do', layers: ['sights', 'swimming'] },
  { title: 'Places to sleep', layers: ['huts', 'mountainhuts', 'hotels', 'guesthouses', 'camping'] },
  { title: 'Getting around', layers: ['lifts', 'carsharing', 'bikerental'] },
] as const satisfies readonly { title: string; layers: readonly OverlayCapability[] }[]
export type MoreLayer = (typeof MORE_LAYERS)[number]['layers'][number]

/** Those the activity has, a group left with none dropped */
export const moreLayers = (activity: Activity): { title: string; layers: MoreLayer[] }[] =>
  MORE_LAYERS.map((g) => ({ title: g.title, layers: g.layers.filter((id) => isOn(activity, id)) })).filter((g) => g.layers.length > 0)

// Always as the activity has them: a sport's own routes
const OWN = ['cycling', 'mtb', 'skating', 'rideclosures', 'xcski', 'sledging', 'my-hikes'] as const satisfies readonly OverlayCapability[]
const DRAWN = new Set<string>([...PHONE_LAYERS, ...MORE_LAYERS.flatMap((g) => g.layers), ...OWN, CANTONS, BUILDINGS_ID])

/** Of the layers on, those it draws: one left on in the other version (the fog, the snow) has no switch to turn it off here */
export const drawnOnPhone = <T extends string>(overlays: T[]): T[] => overlays.filter((o) => DRAWN.has(o))

const BASE_NAMES = { light: 'Light', winter: 'Winter', aerial: 'Satellite', color: 'National map', 'color-winter': 'National map winter' }
export type Base = { id: string; name: string }
const named = (ids: (keyof typeof BASE_NAMES)[]): Base[] => ids.map((id) => ({ id, name: BASE_NAMES[id] }))

/** All of them: one from a link or kept from before has its tile too, where the activity doesn't offer it */
export const ALL_BASES = named(['light', 'winter', 'aerial', 'color', 'color-winter'])

type Bases = { first: Base[]; more: Base[] }
const SUMMER: Bases = { first: named(['light', 'color', 'aerial']), more: [] }
const WINTER: Bases = { first: named(['winter', 'color-winter', 'aerial']), more: named(['light', 'color']) }
const BASES: Record<string, Bases> = { 'winter-hiking': WINTER, xcski: { ...WINTER, more: named(['color']) } }

/** The base maps, in order: the first ones, by the activity's season, always in the Layers sheet, the others in More layers (in summer none: the winter maps don't fit) */
export const phoneBases = (activity: Activity): Bases => BASES[activity.id] ?? SUMMER

/** A choice kept from when the activity had other base maps: on the one it starts with */
export const onOwnBase = <T extends { base: string }>(activity: Activity, choice: T | null): T | null => {
  const { first, more } = phoneBases(activity)
  return choice && ![...first, ...more].some((b) => b.id === choice.base) ? { ...choice, base: activity.baseMap ?? first[0].id } : choice
}
