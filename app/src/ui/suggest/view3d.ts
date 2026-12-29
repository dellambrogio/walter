// Pictures of hikes in 3D, for their cards: one hidden map with the terrain flies to each in turn and is photographed. On swisstopo's
// winter map for a winter trail, on the aerial photos for the others.

import * as maplibregl from 'maplibre-gl'
import { BASE_MAPS, SWISS_BOUNDS, TERRAIN } from '../../basemap/basemaps'
import { fetchStage, type StageSummary } from '../../data_providers/swissmobility/api'
import { toWgs84 } from '../../data_providers/swisstopo/geo'
import { wayPoints, type StageWay } from '../../data_providers/ways'
import { lightAt } from '../../layers/sunLight'
import { levelColor, WINTER } from '../shared/levels'

const PITCH = 58
/** ms for one picture: one that isn't complete by then isn't taken, and the flat map stays */
const WAIT_MS = 12_000
const LINE = 'hike'
/** How much of the picture the line may take, across and up: a card may cut its edges */
const FILL = 0.5
const CLOSEST = 14.5

const isWinter = (s: StageSummary) => WINTER.includes(s.level)

/** Looking uphill, so the slope faces the viewer: from the middle of the lower half to that of the upper one; north for a flat hike */
export function uphill(points: { at: [number, number]; low: number; top: number }[]): number {
  if (points.length < 4) return 0
  const byHeight = [...points].sort((a, b) => a.low + a.top - b.low - b.top)
  const half = Math.floor(points.length / 2)
  const middle = (part: typeof points, i: 0 | 1) => part.reduce((sum, p) => sum + p.at[i], 0) / part.length
  const [low, high] = [byHeight.slice(0, half), byHeight.slice(-half)]
  if (byHeight[points.length - 1].top - byHeight[0].low < 100) return 0
  return (Math.atan2(middle(high, 0) - middle(low, 0), middle(high, 1) - middle(low, 1)) * 180) / Math.PI
}

function styleOf(winter: boolean): string | maplibregl.StyleSpecification {
  const base = BASE_MAPS.find((b) => b.id === (winter ? 'winter' : 'aerial'))!
  if (base.style) return base.style
  return {
    version: 8,
    sources: { base: { type: 'raster', tiles: [base.tiles!], tileSize: 256, maxzoom: base.maxzoom, bounds: SWISS_BOUNDS } },
    layers: [{ id: 'base', type: 'raster', source: 'base' }],
  }
}

const event = (map: maplibregl.Map, name: 'load' | 'idle', signal: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`3D picture: no ${name} in time`)), WAIT_MS)
    signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true })
    map.once(name, () => {
      clearTimeout(timer)
      resolve()
    })
  })

/** Moves the camera so the line, as seen tilted, fills the picture's middle */
function fit(map: maplibregl.Map, line: [number, number][], width: number, height: number) {
  for (let i = 0; i < 3; i++) {
    const at = line.map((p) => map.project(p))
    const [xs, ys] = [at.map((p) => p.x), at.map((p) => p.y)]
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
    const closer = Math.min((width * FILL) / Math.max(x1 - x0, 1), (height * FILL) / Math.max(y1 - y0, 1))
    map.jumpTo({ center: map.unproject([(x0 + x1) / 2, (y0 + y1) / 2]), zoom: Math.min(map.getZoom() + Math.log2(closer), CLOSEST) })
  }
}

/** Pictures the hikes one after the other, handing over each as it's taken; one with parts missing is left out, and it stops where 3D fails (no WebGL) */
export async function picture3d(hikes: StageSummary[], ways: Record<string, StageWay>, [width, height]: readonly [number, number], onPicture: (id: string, url: string) => void, signal: AbortSignal): Promise<void> {
  for (const winter of [true, false]) {
    const some = hikes.filter((s) => isWinter(s) === winter)
    if (!some.length || signal.aborted) continue
    const container = document.createElement('div')
    container.setAttribute('aria-hidden', 'true')
    container.style.cssText = `position:fixed;left:-9999px;top:0;width:${width}px;height:${height}px;visibility:hidden`
    document.body.append(container)
    let map: maplibregl.Map | null = null
    try {
      map = new maplibregl.Map({
        container, style: styleOf(winter), bounds: some[0].bbox, interactive: false, attributionControl: false, pixelRatio: 1, fadeDuration: 0,
        canvasContextAttributes: { preserveDrawingBuffer: true }, // read back once it's drawn
      })
      let failed = 0
      map.on('error', () => failed++) // a tile missing
      await event(map, 'load', signal)
      // tiles drawn larger than they are: a quarter to a tenth of the download, and a small picture shows no difference
      map.addSource('terrain', { type: 'raster-dem', tiles: [TERRAIN.tiles], tileSize: 1024, encoding: 'terrarium', maxzoom: TERRAIN.maxzoom })
      map.setTerrain({ source: 'terrain', exaggeration: TERRAIN.exaggeration })
      const { sky, horizon } = lightAt(90)
      map.setSky({ 'sky-color': sky, 'horizon-color': horizon, 'fog-color': horizon, 'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.6, 'fog-ground-blend': 0.75, 'atmosphere-blend': 0 })
      map.addSource(LINE, { type: 'geojson', data: { type: 'FeatureCollection', features: [] } })
      const layout = { 'line-cap': 'round', 'line-join': 'round' } as const
      map.addLayer({ id: 'hike-edge', type: 'line', source: LINE, layout, paint: { 'line-color': '#fff', 'line-width': 9 } })
      map.addLayer({ id: 'hike-line', type: 'line', source: LINE, layout, paint: { 'line-color': '#000', 'line-width': 5 } })
      for (const hike of some) {
        const stage = await fetchStage(hike.id, signal)
        const line = stage.line.map(toWgs84)
        const way = ways[hike.id]
        map.getSource<maplibregl.GeoJSONSource>(LINE)?.setData({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: line } })
        map.setPaintProperty('hike-line', 'line-color', levelColor(hike.level))
        const bearing = way ? uphill(wayPoints(way)) : 0
        const camera = map.cameraForBounds(hike.bbox, { bearing, padding: Math.round(height * 0.16) })
        map.jumpTo({ ...camera, bearing, pitch: PITCH, zoom: Math.min(camera?.zoom ?? 12, CLOSEST) })
        fit(map, line, width, height)
        failed = 0
        await event(map, 'idle', signal)
        if (failed) continue // parts of the map missing: the flat map stays
        const blob = await new Promise<Blob | null>((resolve) => map!.getCanvas().toBlob(resolve, 'image/jpeg', 0.85))
        if (blob && !signal.aborted) onPicture(hike.id, URL.createObjectURL(blob))
      }
    } finally {
      map?.remove()
      container.remove()
    }
  }
}
