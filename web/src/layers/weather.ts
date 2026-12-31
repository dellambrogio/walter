// The weather (MeteoSwiss forecast): a symbol and the day's maximum per forecast point, for the day chosen
// above the map; thinned out where they collide, the higher point winning. On top of everything. The symbol is
// MeteoSwiss's for the day (its daytime pictogram); with a time picked in Conditions, the model's (the Clouds
// forecast's) at the point for that hour, as the Clouds layer shows it, when it reaches the day.

import type * as maplibregl from 'maplibre-gl'
import { cloudsAt, cloudsSky, type WeatherPoints } from '../data_providers/meteoswiss/api'
import type { CloudsSky } from '../ui/map/useCloudsSky'
import { SKIES, sky, summary, temp, type Sky } from '../data_providers/meteoswiss/weather'
import { EMPTY, INK, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { iconAt } from './stages'
import { drawSky } from './weatherSymbols'
import { addLayer } from '../ui/map/layerOrder'
import { provideImage } from './lazyImages'

export const WEATHER: Overlay = { id: 'weather', label: 'Weather', minzoom: 0, opacity: 1, attribution: 'Weather: MeteoSwiss' }

const ID = 'weather'

export function addWeather(ctx: LayerContext) {
  const { map } = ctx
  for (const s of SKIES) provideImage(map, `sky-${s}`, () => drawSky(s, 40, 2), { pixelRatio: 2 })
  map.addSource(ID, { type: 'geojson', data: EMPTY, attribution: '© MeteoSwiss' })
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
  // Drawn over the icons that open on a click (a webcam, hut, place…), but a click goes to them: so does the hover
  hoverTooltip(ctx, [ID], (f) => tip(`${f.properties.name} · ${Number(f.properties.height_m).toLocaleString('de-CH')} m`, ...[f.properties.summary, f.properties.basis].filter(Boolean).map(String)), { skip: (e) => iconAt(map, e.point) })
}

/** The symbols for `date`, shown or hidden */
export function setWeather(map: maplibregl.Map, weather: WeatherPoints | null, date: string | null, visible: boolean, model: CloudsSky | null = null) {
  const i = weather && date ? weather.dates.indexOf(date) : -1
  const features = i < 0 ? [] : weather!.points.flatMap((p) => {
    const d = p.days[i]
    if (!d) return []
    const at = model && cloudsAt(model.grid, p.lon, p.lat)
    const fromModel = at ? cloudsSky([at]) : null
    const s = fromModel ?? sky(d)
    if (!s) return []
    const properties = {
      sky: s satisfies Sky,
      label: d.tmax === null ? '' : `${temp(d.tmax)}°`,
      rank: -p.height_m, // where they collide, the higher point wins: closer to where hikes go
      name: p.name,
      height_m: p.height_m,
      summary: summary(d, s),
      basis: fromModel ? `Symbol: at ${model!.hour} (model)` : '',
    }
    return [{ type: 'Feature' as const, geometry: { type: 'Point' as const, coordinates: [p.lon, p.lat] }, properties }]
  })
  setData(map, ID, { type: 'FeatureCollection', features })
  show(map, ID, visible)
}
