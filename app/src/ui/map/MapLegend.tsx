import * as maplibregl from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'
import { fogLegend, fogSource, windLegend, windSource, type FogHour, type FogIndex, type WindHour, type WindIndex } from '../../data_providers/meteoswiss/api'
import { FOG_RGBA, OVERCAST_ALPHA, OVERCAST_LIGHT, OVERCAST_SHADE } from '../../layers/fog'
import { DECK_COLOR, SEA_COLOR } from '../../layers/fogSea'
import { GUST_BANDS } from '../../layers/wind'

const rgb = (c: readonly number[], alpha = 1) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha})`
// The swatches in the colours the layers draw: 2D's tiles (layers/fog.ts), 3D's surfaces (layers/fogSea.ts)
const FOG_2D = rgb(FOG_RGBA, FOG_RGBA[3])
const OVERCAST_2D = `linear-gradient(135deg, ${rgb(OVERCAST_LIGHT, OVERCAST_ALPHA)} 30%, ${rgb(OVERCAST_SHADE, OVERCAST_ALPHA)})`
const FOG_3D = rgb(SEA_COLOR)
const OVERCAST_3D = rgb(DECK_COLOR)

const Swatch = ({ background }: { background: string }) => <span className="legend-swatch" style={{ background }} aria-hidden="true" />

/** The map's scale bar (MapLibre's, kept up to date as the map moves), in the legend rather than on the map */
function Scale({ map }: { map: maplibregl.Map }) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const control = new maplibregl.ScaleControl({ maxWidth: 140 })
    box.current?.appendChild(control.onAdd(map))
    return () => control.onRemove()
  }, [map])
  return <div ref={box} className="legend-scale" />
}

export type LegendFog = { index: FogIndex | null; day: string; hour: FogHour | null }
export type LegendWind = { index: WindIndex | null; day: string; hour: WindHour | null }

/** Open or closed as the person last left it since the page loaded; until then closed */
let chosen = false

/**
 * The map's legend: a drawer, the whole height of the screen, sliding in from
 * its right edge; closed, only its handle ("Legend", written down it) shows, on the edge halfway down. In it the map's scale, and a section
 * per weather layer that's on (Fog, Wind) with the colours it draws on the map and what they stand for (the fog top, the gusts' km/h) or why
 * there's nothing (no forecast for the day), the day and hour once when the layers agree (else in each section), and
 * the sources and runs. It opens by itself when a layer has no forecast for the day: an empty map would look broken.
 */
export function MapLegend({ map, fog, wind, terrain }: { map: maplibregl.Map | null; fog: LegendFog | null; wind: LegendWind | null; terrain: boolean }) {
  const fogRow = fog && fogLegend(fog.index, fog.day, fog.hour)
  const windRow = wind && windLegend(wind.index, wind.day, wind.hour)
  const missing = [fogRow, windRow].some((row) => row && !row.when) ? `${fog?.day}|${wind?.day}` : null
  const [open, setOpen] = useState(() => !!missing || chosen)
  const [opened, setOpened] = useState(missing) // once per day picked
  if (missing !== opened) {
    setOpened(missing)
    if (missing) setOpen(true)
  }
  const toggle = (to: boolean) => {
    chosen = to
    setOpen(to)
  }
  const whens = [...new Set([fogRow?.when, windRow?.when].filter((w): w is string => !!w))]
  const shared = whens.length <= 1
  const own = (when: string | null) => (!shared && when ? <dd className="legend-when">{when}</dd> : null)
  return (
    <aside className={`map-legend${open ? ' open' : ''}`} aria-label="Map legend">
      <button type="button" className="legend-tab" aria-expanded={open} aria-controls="map-legend-key" title={open ? 'Hide the legend' : 'Show the legend'} onClick={() => toggle(!open)}>
        Legend
      </button>
      <figure id="map-legend-key" className="legend-key" inert={!open}>
        <figcaption className="legend-head">
          <span className="legend-title">Legend</span>
          <button type="button" className="close" aria-label="Close the legend" onClick={() => toggle(false)}>×</button>
        </figcaption>
        {(fog || wind) && <p className="legend-day">{shared ? whens[0] ?? 'No forecast' : 'Forecast'}</p>}
        {fogRow && (
          <dl className="legend-section">
            <dt>Fog</dt>
            {own(fogRow.when)}
            {fogRow.top && (
              <dd><Swatch background={terrain ? FOG_3D : FOG_2D} />{terrain ? 'Sea of fog' : 'Under fog'}, top {fogRow.top}</dd>
            )}
            {fogRow.overcast && (
              <dd><Swatch background={terrain ? OVERCAST_3D : OVERCAST_2D} />{fogRow.overcast === 'mostly' ? 'Overcast' : 'Overcast in places'}</dd>
            )}
            {fogRow.message && <dd className="legend-message">{fogRow.message[0].toUpperCase() + fogRow.message.slice(1)}</dd>}
          </dl>
        )}
        {windRow && (
          <dl className="legend-section">
            <dt>Gusts</dt>
            {own(windRow.when)}
            {windRow.when
              ? GUST_BANDS.slice(1).map(([from, color, name]) => (
                  <dd key={from}><Swatch background={color ?? 'transparent'} />{name} km/h</dd>
                ))
              : <dd className="legend-message">{windRow.message && windRow.message[0].toUpperCase() + windRow.message.slice(1)}</dd>}
          </dl>
        )}
        {map && (
          <dl className="legend-section">
            <dt>Scale</dt>
            <dd><Scale map={map} /></dd>
          </dl>
        )}
        {(fog || wind) && <div className="legend-sources">
          {fog && <p>{fog.index ? fogSource(fog.index) : 'Fog: MeteoSwiss (ICON-CH1, ICON-CH2)'}</p>}
          {wind && <p>{wind.index ? windSource(wind.index) : 'Wind: MeteoSwiss (ICON-CH1, ICON-CH2)'}</p>}
        </div>}
      </figure>
    </aside>
  )
}
