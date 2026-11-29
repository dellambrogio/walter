// The hiking trails (swissTLM3D, yellow, red-white and blue-white as signposted), as swisstopo map tiles
// from zoom 11. The map draws them; nothing of ours here.

import { wmts } from '../basemap/basemaps'
import type { Overlay } from './overlays'

export const TRAILS: Overlay = {
  id: 'trails',
  label: 'Hiking trails',
  tiles: wmts('ch.swisstopo.swisstlm3d-wanderwege', 'png'),
  minzoom: 11,
  opacity: 0.7,
}
