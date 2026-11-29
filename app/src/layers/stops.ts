// The public transport stops (Federal Office of Transport), as map tiles from zoom 11. The map draws them;
// nothing of ours here. (The stops a hike starts and ends at come from transport.opendata.ch, see
// plannedHikes.ts and data_providers/sbb.)

import { wmts } from '../basemap/basemaps'
import type { Overlay } from './overlays'

export const STOPS: Overlay = {
  id: 'stops',
  label: 'ÖV stops',
  tiles: wmts('ch.bav.haltestellen-oev', 'png'),
  minzoom: 11,
  opacity: 1,
  attribution: '© FOT (BAV)',
}
