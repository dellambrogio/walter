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
