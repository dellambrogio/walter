// Links to SchweizMobil's site. A hike's or winter trail's page comes with its data; a ride's is made from its number

import type { RideKind } from '../data_providers/openstreetmap/types'

const PAGES: Record<RideKind, string> = { cycling: 'cycling', mtb: 'mountainbiking', skating: 'skating' }
export const ridePage = (kind: RideKind, number: string) => `https://schweizmobil.ch/en/${PAGES[kind]}-in-switzerland/route-${number}`
