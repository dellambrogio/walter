// The panorama shows the main map's layers on a base map of its own (its panel's choice, the layers too): the main
// map's style (sources, layers, what's shown, their data) copied into the panorama's map and kept in step as the main
// map changes (layers switched, data set, the light), at most a couple of times a second; the images our layers draw
// themselves (addImage) copied when the panorama's map needs one. On top, the panorama's own: its base map, the main
// map's layers left out if not wanted, the terrain at its true height, the flat map (eye level can't be drawn on the
// globe) and its sky. deck.gl's 3D layers (lift cables, sea of fog, vehicles) are custom layers: not copied.

import type * as maplibregl from 'maplibre-gl'
import { baseLayersOf, baseVisibility, isBaseLayer } from '../../basemap/baseLayers'
import type { PanoramaLayers } from '../../storage/store'

const THROTTLE_MS = 400
/** The light at the hour picked: kept with the base map alone (it's the time of day, not a layer) */
const LIGHT_LAYERS = new Set(['sun-shade', 'sun-cast'])

const visibility = (on: boolean) => (on ? 'visible' : 'none') as 'visible' | 'none'

/** The main map's style as the panorama draws it */
export function panoramaStyle(main: maplibregl.Map, sky: maplibregl.SkySpecification, choice: PanoramaLayers): maplibregl.StyleSpecification {
  const style = main.getStyle()
  const vector = baseLayersOf(main)
  const base = baseVisibility(choice.base, vector)
  const layers = style.layers.map((layer) => {
    const own = base.get(layer.id)
    const hide = own === undefined && !choice.layers && !LIGHT_LAYERS.has(layer.id) && !isBaseLayer(layer.id, vector)
    if (own === undefined && !hide) return layer
    return { ...layer, layout: { ...layer.layout, visibility: visibility(own ?? false) } } as maplibregl.LayerSpecification
  })
  return {
    ...style,
    layers,
    terrain: style.sources.terrain ? { source: 'terrain', exaggeration: 1 } : undefined,
    projection: { type: 'mercator' },
    sky,
  }
}

/** Copies an image of the main map's into the panorama's, when the panorama's needs it */
function copyImage(main: maplibregl.Map, panorama: maplibregl.Map, id: string) {
  if (panorama.hasImage(id)) return
  const image = main.getImage(id)
  if (!image) return
  const { data, pixelRatio, sdf, stretchX, stretchY, content, textFitWidth, textFitHeight } = image
  panorama.addImage(id, { width: data.width, height: data.height, data: new Uint8Array(data.data) }, { pixelRatio, sdf, stretchX, stretchY, content, textFitWidth, textFitHeight })
}

/** Keeps the panorama's map in step with the main map's style until stop(); sync() at once after a new choice */
export function mirror(
  main: maplibregl.Map,
  panorama: maplibregl.Map,
  sky: () => maplibregl.SkySpecification,
  choice: () => PanoramaLayers,
): { sync: () => void; stop: () => void } {
  let timer = 0
  let last = 0
  const sync = () => {
    clearTimeout(timer)
    timer = 0
    last = performance.now()
    try {
      panorama.setStyle(panoramaStyle(main, sky(), choice()), { diff: true })
    } catch (e) {
      console.warn('Panorama: the main map’s layers could not be copied', e)
    }
  }
  const schedule = () => {
    if (timer) return
    timer = window.setTimeout(sync, Math.max(0, last + THROTTLE_MS - performance.now()))
  }
  // A layer shown or hidden, a paint or a filter changed; a source's data set (not a tile loaded)
  const onStyle = () => schedule()
  const onSource = (e: maplibregl.MapSourceDataEvent) => {
    if (!e.tile && (e.sourceDataType === 'content' || e.sourceDataType === 'metadata')) schedule()
  }
  // an image the panorama's map lacks, from the main map's, before it counts as missing
  panorama.setMissingStyleImageResolver((id) => copyImage(main, panorama, id))
  main.on('styledata', onStyle)
  main.on('sourcedata', onSource)
  return {
    sync,
    stop: () => {
      clearTimeout(timer)
      main.off('styledata', onStyle)
      main.off('sourcedata', onSource)
    },
  }
}
