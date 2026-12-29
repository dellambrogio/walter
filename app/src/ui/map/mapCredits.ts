// The map's credits, bottom left: who made what it shows, as OpenStreetMap, swisstopo and MeteoSwiss ask to be named on the map
// itself (doc/data-providers.md). MapLibre's own control: only the sources of the layers that are on, folded to a © once the map
// is moved. Here also some seconds after the first view, which OpenStreetMap's guidelines allow from five on.

import { AttributionControl, type ControlPosition, type Map as MapLibreMap } from 'maplibre-gl'

const READ_MS = 5000
const OPEN = 'maplibregl-compact-show'

/** more: what no source of the map says, such as the Panorama's peak names */
export function addCredits(map: MapLibreMap, where: ControlPosition = 'bottom-left', more?: string): void {
  const credits = new AttributionControl({ compact: true, customAttribution: more })
  map.addControl(credits, where)
  const box = map.getContainer().querySelector('.maplibregl-ctrl-attrib')
  const fold = () => box?.classList.remove(OPEN)
  // Whatever opens them (the first view, the ©, MapLibre itself), they fold READ_MS after they can be seen: not under the splash
  const first = map.getContainer().closest('.map-first')
  let timer: ReturnType<typeof setTimeout> | undefined
  const isOpen = () => !!box?.classList.contains(OPEN) && (!first || first.classList.contains('shown'))
  let was = false
  const onChange = () => {
    if (isOpen() === was) return
    was = isOpen()
    clearTimeout(timer)
    if (was) timer = setTimeout(fold, READ_MS)
  }
  const watch = new MutationObserver(onChange)
  for (const el of [box, first]) if (el) watch.observe(el, { attributes: true, attributeFilter: ['class'] })
  onChange()
  // A click anywhere but on the ©, which is MapLibre's, folds them, as on a panel; not a dialog's (the Welcome's Skip), as they weren't
  // read yet
  const onClick = (e: MouseEvent) => {
    if (!(e.target as Element | null)?.closest?.('.maplibregl-ctrl-attrib-button, [aria-modal=true], dialog')) fold()
  }
  document.addEventListener('click', onClick, true)
  map.once('remove', () => { clearTimeout(timer); watch.disconnect(); document.removeEventListener('click', onClick, true) })
}
