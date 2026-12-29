// The map's credits, bottom left: who made what it shows, as OpenStreetMap, swisstopo and MeteoSwiss ask to be named on the map
// itself (doc/data-providers.md). MapLibre's own control: only the sources of the layers that are on, folded to a © once the map
// is moved. Here also some seconds after the first view, which OpenStreetMap's guidelines allow from five on.

import { AttributionControl, type ControlPosition, type Map as MapLibreMap } from 'maplibre-gl'

const READ_MS = 5000

/** more: what no source of the map says, such as the Panorama's peak names */
export function addCredits(map: MapLibreMap, where: ControlPosition = 'bottom-left', more?: string): void {
  const credits = new AttributionControl({ compact: true, customAttribution: more })
  map.addControl(credits, where)
  const fold = () => map.getContainer().querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show')
  let timer: ReturnType<typeof setTimeout> | undefined
  const foldLater = () => { clearTimeout(timer); timer = setTimeout(fold, READ_MS) }
  map.once('idle', foldLater)
  // The ©'s own click is MapLibre's, which opens and folds them: opened, they fold by themselves too. A click anywhere else folds
  // them, as on a panel; not a dialog's (the Welcome's Skip), as they weren't read yet
  const onClick = (e: MouseEvent) => {
    const at = e.target as Element | null
    if (at?.closest?.('.maplibregl-ctrl-attrib-button')) foldLater()
    else if (!at?.closest?.('[aria-modal=true], dialog')) fold()
  }
  document.addEventListener('click', onClick, true)
  map.once('remove', () => { clearTimeout(timer); document.removeEventListener('click', onClick, true) })
}
