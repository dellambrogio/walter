// What the layers share: the map they draw on, one tooltip popup, and small MapLibre helpers

import maplibregl, { type MapLayerMouseEvent, type MapGeoJSONFeature } from 'maplibre-gl'

/** Passed to every layer when it's added: the map, the one tooltip popup, and whether a hike is being drawn */
export type LayerContext = {
  map: maplibregl.Map
  popup: maplibregl.Popup
  planning: () => boolean
  /** The first label layer of the base map: our lines go under the place names */
  beforeLabels: string | undefined
}

export const INK = '#0b0b0b'
export const EMPTY = { type: 'FeatureCollection' as const, features: [] }
export const ROUND = { 'line-cap': 'round' as const, 'line-join': 'round' as const }
export const HIDDEN = { visibility: 'none' as const }

export const show = (map: maplibregl.Map, id: string, visible: boolean) =>
  map.setLayoutProperty(id, 'visibility', visible ? 'visible' : 'none')

export const setData = (map: maplibregl.Map, source: string, data: GeoJSON.GeoJSON) =>
  (map.getSource(source) as maplibregl.GeoJSONSource).setData(data)

/** The cursor when it leaves a feature: a crosshair while drawing a hike */
export const resetCursor = ({ map, planning }: LayerContext) => {
  map.getCanvas().style.cursor = planning() ? 'crosshair' : ''
}

/** A tooltip on hover over `layers`; `skip` lets a layer on top (the stages) win */
export function hoverTooltip(
  ctx: LayerContext,
  layers: string[],
  content: (feature: MapGeoJSONFeature) => HTMLElement,
  { cursor = 'default', skip }: { cursor?: string; skip?: (e: MapLayerMouseEvent) => boolean } = {},
) {
  const { map, popup } = ctx
  for (const layer of layers) {
    map.on('mousemove', layer, (e) => {
      if (skip?.(e)) return
      const feature = e.features?.[0]
      if (!feature) return
      map.getCanvas().style.cursor = cursor
      popup.setLngLat(e.lngLat).setDOMContent(content(feature)).addTo(map)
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
