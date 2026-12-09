// The weather (MeteoSwiss forecast): a symbol and the day's maximum per forecast point, for the day chosen
// above the map; thinned out where they collide, the higher point winning. On top of everything.

import type * as maplibregl from 'maplibre-gl'
import type { WeatherPoints } from '../data_providers/meteoswiss/api'
import { SKIES, sky, summary, temp, type Sky } from '../data_providers/meteoswiss/weather'
import { EMPTY, INK, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { drawSky } from './weatherSymbols'
import { addLayer } from '../ui/map/layerOrder'

export const WEATHER: Overlay = { id: 'weather', label: 'Weather', minzoom: 0, opacity: 1, attribution: 'Weather: MeteoSwiss' }

const ID = 'weather'

export function addWeather(ctx: LayerContext) {
  const { map } = ctx
  for (const s of SKIES) map.addImage(`sky-${s}`, drawSky(s, 40, 2), { pixelRatio: 2 })
  map.addSource(ID, { type: 'geojson', data: EMPTY })
  addLayer(map, {
    id: ID,
    type: 'symbol',
    source: ID,
    layout: {
      visibility: 'none',
      'icon-image': ['concat', 'sky-', ['get', 'sky']],
      'icon-size': ['interpolate', ['linear'], ['zoom'], 7, 0.75, 11, 1],
      'text-field': ['get', 'label'],
      'text-font': ['Frutiger Neue Condensed Bold'],
      'text-size': 13,
      'text-anchor': 'top',
      'text-offset': [0, 1.3],
      'text-optional': true,
      'symbol-sort-key': ['get', 'rank'],
    },
    paint: { 'text-color': INK, 'text-halo-color': '#ffffff', 'text-halo-width': 1.5 },
  })
  hoverTooltip(ctx, [ID], (f) => tip(`${f.properties.name} · ${Number(f.properties.height_m).toLocaleString('de-CH')} m`, String(f.properties.summary)))
}

/** The symbols for `date`, shown or hidden */
export function setWeather(map: maplibregl.Map, weather: WeatherPoints | null, date: string | null, visible: boolean) {
  const i = weather && date ? weather.dates.indexOf(date) : -1
  const features = i < 0 ? [] : weather!.points.flatMap((p) => {
    const d = p.days[i]
    const s = d && sky(d)
    if (!d || !s) return []
    const properties = {
      sky: s satisfies Sky,
      label: d.tmax === null ? '' : `${temp(d.tmax)}°`,
      rank: -p.height_m, // where they collide, the higher point wins: closer to where hikes go
      name: p.name,
      height_m: p.height_m,
      summary: summary(d),
    }
    return [{ type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [p.lon, p.lat] }, properties }]
  })
  setData(map, ID, { type: 'FeatureCollection', features })
  show(map, ID, visible)
}
