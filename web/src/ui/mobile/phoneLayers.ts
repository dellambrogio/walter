// What the map can show, of all the layers

import { CANTONS } from '../../basemap/basemaps'
import type { Activity, OverlayCapability } from '../activities/activities'

/** Those in its Layers sheet */
export const PHONE_LAYERS = ['trails', 'closures', 'viewpoints', 'huts', 'webcams', 'stops'] as const satisfies readonly OverlayCapability[]
// Always as the activity has them: a sport's own routes
const OWN = ['cycling', 'mtb', 'skating', 'rideclosures', 'xcski', 'sledging', 'centres', 'my-hikes'] as const satisfies readonly OverlayCapability[]
const DRAWN = new Set<string>([...PHONE_LAYERS, ...OWN, CANTONS])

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
