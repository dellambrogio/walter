// What the map can show, of all the layers

import { CANTONS } from '../../basemap/basemaps'
import type { OverlayCapability } from '../activities/activities'

/** Those in its Layers sheet */
export const PHONE_LAYERS = ['trails', 'closures', 'viewpoints', 'huts', 'webcams', 'stops'] as const satisfies readonly OverlayCapability[]
// Always as the activity has them: a sport's own routes
const OWN = ['cycling', 'mtb', 'skating', 'rideclosures', 'xcski', 'sledging', 'centres', 'my-hikes'] as const satisfies readonly OverlayCapability[]
const DRAWN = new Set<string>([...PHONE_LAYERS, ...OWN, CANTONS])

/** Of the layers on, those it draws: one left on in the other version (the fog, the snow) has no switch to turn it off here */
export const drawnOnPhone = <T extends string>(overlays: T[]): T[] => overlays.filter((o) => DRAWN.has(o))
