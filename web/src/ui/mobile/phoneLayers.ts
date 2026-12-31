// What the map can show, of all the layers

import { CANTONS } from '../../basemap/basemaps'
import { isOn, type Activity, type OverlayCapability } from '../activities/activities'

/** The common ones, always in its Layers sheet */
export const PHONE_LAYERS = ['trails', 'closures', 'viewpoints', 'webcams', 'stops'] as const satisfies readonly OverlayCapability[]
/** The others, behind More layers there: what a hiker may look for, by what it's for. The weather's aren't here (Plan's matter), nor the specialist ones (tree types) */
export const MORE_LAYERS = [
  { title: 'Skiing', layers: ['centres', 'skirental'] },
  { title: 'Nature', layers: ['steep', 'wildlife', 'dogs', 'parks'] },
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
const DRAWN = new Set<string>([...PHONE_LAYERS, ...MORE_LAYERS.flatMap((g) => g.layers), ...OWN, CANTONS])

/** Of the layers on, those it draws: one left on in the other version (the fog, the snow) has no switch to turn it off here */
export const drawnOnPhone = <T extends string>(overlays: T[]): T[] => overlays.filter((o) => DRAWN.has(o))

/** The base maps to choose from: a quiet one for the hikes, the printed one with every path, the picture */
export const PHONE_BASES = [{ id: 'map', name: 'Map' }, { id: 'detailed', name: 'Detailed' }, { id: 'satellite', name: 'Satellite' }] as const
export type PhoneBase = (typeof PHONE_BASES)[number]['id']

/** Which of them a base map is: one of the desktop's, from a link, counts as the nearest */
export const phoneBase = (base: string): PhoneBase => (base === 'aerial' ? 'satellite' : base.startsWith('color') ? 'detailed' : 'map')

const ON_SNOW = ['winter-hiking', 'xcski']

/** The base map it stands for: on snow, the national map in its winter colours */
export const baseFor = (choice: PhoneBase, activity: Pick<Activity, 'id'>): string =>
  choice === 'satellite' ? 'aerial' : choice === 'map' ? 'light' : ON_SNOW.includes(activity.id) ? 'color-winter' : 'color'
