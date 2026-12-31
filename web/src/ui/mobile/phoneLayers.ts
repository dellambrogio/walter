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

/** The base maps: the first ones always in the Layers sheet, the printed national maps in More layers */
export const PHONE_BASES = [{ id: 'light', name: 'Light' }, { id: 'winter', name: 'Winter' }, { id: 'aerial', name: 'Satellite' }] as const
export const MORE_BASES = [{ id: 'color', name: 'National map' }, { id: 'color-winter', name: 'National map winter' }] as const
