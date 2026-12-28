// The vector base maps' names (swisstopo's styles, light and winter alike) in two groups, one on each side of our signs
// (ui/map/layerOrder.ts): the towns' and villages' names over them, so the place itself always reads, and the minor names
// (hamlets, peaks, roads, the base map's own points) under them, giving way where they collide.

import type { PropertyValueSpecification, SymbolLayerSpecification } from 'maplibre-gl'

type Anchors = PropertyValueSpecification<('center' | 'left' | 'right' | 'top' | 'bottom' | 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right')[]>

/** A layer's id in its own style: without the "winter/" of a style added next to the light one (vectorStyle.ts) */
const ownId = (id: string) => id.slice(id.lastIndexOf('/') + 1)

const TOWNS = ['place_town_village', 'place_city', 'place_country']
/** Whether a base map's layer has the names of towns and villages (and the cities' and countries') */
export const isTownNames = (id: string) => TOWNS.includes(ownId(id))

// Beside the hamlet's dot while there is one (to zoom 14), then on the place itself, else to a side of it
const ANCHORS: Anchors = [
  'step', ['zoom'],
  ['literal', ['bottom-left', 'bottom-right', 'top-left', 'top-right']],
  14, ['literal', ['center', 'bottom', 'top', 'left', 'right']],
]
const MOVABLE = { 'text-variable-anchor': ANCHORS, 'text-radial-offset': 0.9, 'icon-optional': true } satisfies SymbolLayerSpecification['layout']

/** The layout that lets a layer's names move to another side of their place before they're hidden: the hamlets' */
export const movableNames = (id: string) => (ownId(id) === 'place_other' ? MOVABLE : null)

const HALOED = /^(place_(other|town_village|city)|peaks_rank\d|poi_rank\d.*)$/
// The base map's own is 60 % opaque and all blur on the light map, 1 px or less on the winter one: over a line hardly there.
// Nearly opaque it interrupts the line around the letters; 2 px, a little more close up, where the names are large
const HALO = {
  'text-halo-color': 'rgba(242, 242, 242, 0.95)',
  'text-halo-width': ['interpolate', ['linear'], ['zoom'], 14, 2, 18, 3],
  'text-halo-blur': 0.4,
} satisfies SymbolLayerSpecification['paint']

/** The paint that sets a layer's names off from the lines under them: the places', the peaks' and the points' */
export const nameHalo = (id: string) => (HALOED.test(ownId(id)) ? HALO : null)
