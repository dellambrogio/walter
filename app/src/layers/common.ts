// What the layers share: the map they draw on, one tooltip popup, and small MapLibre helpers

import * as maplibregl from 'maplibre-gl'
import { type MapLayerMouseEvent, type MapGeoJSONFeature } from 'maplibre-gl'

/** Passed to every layer when it's added: the map, the one tooltip popup, and whether a hike is being drawn */
export type LayerContext = {
  map: maplibregl.Map
  popup: maplibregl.Popup
  busy: () => boolean // the map is taken by a tool (drawing a hike, picking the Panorama's point): clicks and hovers leave the layers be
}

/** A phone's sheet at half lowers to its card on a tap on the map (ui/shared/useSheet.ts): that tap does only that,
 *  it doesn't also close the stage (a tap on nothing closes it, stages.ts). */
let sheetTapAt = -Infinity
export const markSheetTap = () => { sheetTapAt = performance.now() }
export const sheetTookTap = () => performance.now() - sheetTapAt < 1000

export const INK = '#0b0b0b'
export const EMPTY = { type: 'FeatureCollection' as const, features: [] }
export const ROUND = { 'line-cap': 'round' as const, 'line-join': 'round' as const }
export const HIDDEN = { visibility: 'none' as const }

export const show = (map: maplibregl.Map, id: string, visible: boolean) =>
  map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none')

/** Whether the map is still there (not removed, nor its style lost with the WebGL context): what `map.getStyle()`
 *  tells, without copying the whole style (every base map's layers: ~1.5 ms, on each frame of the trip's animation) */
export const alive = (map: maplibregl.Map) => Boolean(map.style)

export const setData = (map: maplibregl.Map, source: string, data: GeoJSON.GeoJSON) =>
  (map.getSource(source) as maplibregl.GeoJSONSource).setData(data)

/** A round cursor with a sign in it (+ or −), in the drawn hike's magenta, hot spot in its centre */
const signCursor = (sign: string, fallback: string) => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9.5" fill="#a8329b" stroke="#fff" stroke-width="2"/><path d="${sign}" stroke="#fff" stroke-width="2.4" stroke-linecap="round"/></svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 12 12, ${fallback}`
}
/** Drawing a hike: a click on the map adds a waypoint (App.css shows it over the whole map then) */
export const ADD_CURSOR = signCursor('M12 7.5v9M7.5 12h9', 'crosshair')
/** Drawing a hike: Alt+click on a waypoint removes it */
export const REMOVE_CURSOR = signCursor('M7.5 12h9', 'not-allowed')

/** The cursor when it leaves a feature (while drawing a hike, App.css keeps the (+) whatever this says) */
export const resetCursor = ({ map }: LayerContext) => {
  map.getCanvas().style.cursor = ''
}

/** A tooltip on hover over `layers`; `skip` lets a layer on top (the stages) win; `content` gives null for a feature
 *  with no tooltip (the cursor is then the caller's) */
export function hoverTooltip(
  ctx: LayerContext,
  layers: string[],
  content: (feature: MapGeoJSONFeature, e: MapLayerMouseEvent) => HTMLElement | null,
  { cursor = 'default', skip }: { cursor?: string; skip?: (e: MapLayerMouseEvent) => boolean } = {},
) {
  const { map, popup } = ctx
  for (const layer of layers) {
    map.on('mousemove', layer, (e) => {
      if (skip?.(e)) return
      const feature = e.features?.[0]
      if (!feature) return
      const html = content(feature, e)
      if (!html) {
        popup.remove()
        return
      }
      map.getCanvas().style.cursor = cursor
      popup.setLngLat(e.lngLat).setDOMContent(html).addTo(map)
    })
    map.on('mouseleave', layer, () => {
      resetCursor(ctx)
      popup.remove()
    })
  }
}

/** A tooltip: a bold title and a muted line below */
export function tip(title: string, ...lines: string[]): HTMLElement {
  const root = document.createElement('div')
  const strong = document.createElement('strong')
  strong.textContent = title
  root.append(strong)
  for (const text of lines) {
    const line = document.createElement('div')
    line.textContent = text
    root.append(line)
  }
  if (lines.length) root.lastElementChild!.className = 'muted'
  return root
}
