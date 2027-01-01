// The weather's layers in the tab Weather, to switch on and off, several together, with the mountains' shadows or without, and what their colours are.
// On a phone a sheet, opened as Map's Layers are; in a wide window the column's page. The day and the hour are in WeatherTime.tsx.

import { useEffect, useEffectEvent, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { fogLegend } from '../../data_providers/meteoswiss/api'
import { BULLETIN_PAGE } from '../../xlinks/slf'
import { DANGER_COLORS } from '../../layers/avalanches'
import { fogTone } from '../../layers/fogTones'
import { SNOW_CLASSES } from '../../layers/snow'
import { SUN_ALPHA, SUN_RGB } from '../../layers/sunTile'
import { GUST_BANDS } from '../../layers/wind'
import { ShadowIcon } from '../layers/icons'
import { LAYER_TEXT } from '../layers/layerText'
import { itemTile } from '../layers/tiles'
import { BottomSheet } from './BottomSheet'
import { Tiles, type Tile } from './LayersSheet'
import { Row, Rows } from './MenuRows'
import { NAMES, type Condition, type MapWeather, type MapWeatherChoice } from './mapWeather'

const rgba = (c: readonly number[], alpha: number) => `rgba(${c.join(', ')}, ${alpha})`
// As the layer draws them (layers/clouds.ts)
const RAIN = 'repeating-linear-gradient(100deg, transparent 0 3px, #29579e 3px 4.5px)'
const SNOWFALL = 'radial-gradient(circle at 30% 40%, #fff 0 2px, #7389b3 2.5px, transparent 3.5px), radial-gradient(circle at 72% 65%, #fff 0 2px, #7389b3 2.5px, transparent 3.5px), #dfe6f0'
const STORM = 'linear-gradient(135deg, #616675 60%, #fff6d0 60% 70%, #616675 70%)'


type Props = { kinds: Condition[]; value: MapWeatherChoice; onChange: (value: MapWeatherChoice) => void; shown: MapWeather; base: string }

/** On a phone: as Map's Layers sheet, with the weather's tiles */
export function WeatherSheet({ onClose, ...layers }: Props & { onClose: () => void }) {
  const [legend, setLegend] = useState(false)
  const { value, shown, base } = layers
  return legend ? (
    <BottomSheet key="legend" title="Legend" at="tools" onClose={onClose} onBack={() => setLegend(false)}>
      <Key day={value.day} shown={shown} base={base} />
      {!shown.loading && !shown.overlays.some((id) => id !== 'weather') && <p className="m-weather-none">No layer with colours is on the map</p>}
    </BottomSheet>
  ) : (
    <BottomSheet key="layers" title="Layers" at="tools" onClose={onClose}>
      <Tiles tiles={weatherTiles(layers, true)} />
      <div className="m-more-layers">
        <Rows><Row name="Legend" sub="What the colours mean" onClick={() => setLegend(true)} /></Rows>
      </div>
    </BottomSheet>
  )
}

/** over: in place of what's open (a hike's card) until it's closed. onClose null: nothing is under it, and it stays. selected: the selected hike's bar, at its top */
export function WeatherPanel({ over, onClose, selected, ...layers }: Props & { over: boolean; onClose: (() => void) | null; selected: ReactNode }) {
  // Escape closes it wherever the focus is (its tab, the map), but while typing: heard on the document, after what's on top
  // (sheets, dialogs: the window's capture phase) and before the card behind it (the window). Not while it's hidden, as in drawing
  const panel = useRef<HTMLElement>(null)
  const escape = useEffectEvent((e: KeyboardEvent) => {
    if (e.key !== 'Escape' || !onClose || (e.target as Element | null)?.closest?.('input, textarea, select') || !panel.current?.checkVisibility({ visibilityProperty: true })) return
    e.stopImmediatePropagation()
    onClose()
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => escape(e)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  return (
    <section ref={panel} className={`m-weather${over ? ' over' : ''}`} aria-label="Weather layers">
      {selected}
      <h2>Weather</h2>
      <Tiles tiles={weatherTiles(layers, false)} />
      <Key day={layers.value.day} shown={layers.shown} base={layers.base} />
    </section>
  )
}

/** legend: the colours are on the page Legend, not under the tiles */
function weatherTiles({ kinds, value, onChange }: Props, legend: boolean): Tile[] {
  const { conditions, shadow } = value
  return kinds.flatMap((id) => {
    const { label, icon } = itemTile(id)
    const on = conditions.includes(id)
    const tile: Tile = { id, label: NAMES[id] ?? label, icon, about: LAYER_TEXT[id].about, on, colours: legend && id !== 'weather', flip: () => onChange({ ...value, conditions: on ? conditions.filter((c) => c !== id) : [...conditions, id] }) }
    return id === 'sunlight' ? [tile, { id: 'shadow', label: 'Shadow', icon: <ShadowIcon />, about: 'The mountains’ shadows at the hour picked', on: shadow, colours: false, flip: () => onChange({ ...value, shadow: !shadow }) }] : [tile]
  })
}

const swatch = (name: string, background: string) => ({ name, style: { background } satisfies CSSProperties })

function Key({ day, shown, base }: Pick<Props, 'shown' | 'base'> & { day: string }) {
  const { overlays, loading } = shown
  const has = (id: Condition) => overlays.includes(id)
  const alone = overlays.length === 1
  const colours: ReturnType<typeof swatch>[] = []
  if (has('sunlight')) colours.push(swatch(alone ? 'Sun, between the clouds and above the fog' : 'Sun', rgba(SUN_RGB, SUN_ALPHA)))
  if (has('clouds')) colours.push(swatch('Rain', RAIN), swatch('Snowfall', SNOWFALL), ...(shown.cloudsHour?.storm ? [swatch('Thunderstorm', STORM)] : []))
  if (has('fog')) {
    const { top, overcast } = fogLegend(shown.fogIndex, day, shown.fogHour)
    const tone = fogTone(base)
    if (top) colours.push(swatch(`Fog up to ${top}`, rgba(tone.fog, tone.fogAlpha)))
    if (overcast) colours.push(swatch(overcast === 'mostly' ? 'Overcast' : 'Overcast in places', rgba(tone.overcastLight, tone.overcastAlpha)))
    if (!top && !overcast) colours.push(swatch('No sea of fog', 'none'))
  }
  return (
    <div className="m-weather-key legend">
      {loading && <p>Loading…</p>}
      {colours.length > 0 && <Colours of={colours} />}
      {has('freshsnow') && <p>Fresh snow{has('snow') && ' (squares)'}: the last 24 hours</p>}
      {(has('snow') || has('freshsnow')) && <Scale label="Snow, cm" steps={SNOW_CLASSES.map(([from, color]) => [from === 0 ? '0' : `${from}+`, color])} />}
      {has('avalanches') && (
        <>
          <Scale label="Danger" steps={DANGER_COLORS.slice(1).map((color, i) => [`${i + 1}`, color])} />
          <p>◆ accident this season · <a href={BULLETIN_PAGE} target="_blank" rel="noreferrer">SLF’s bulletin ↗</a></p>
        </>
      )}
      {has('wind') && <Scale label="Gusts, km/h" steps={GUST_BANDS.map(([, color, name]) => [name === 'under 20' ? '<20' : name.replace('-', '–'), color])} />}
    </div>
  )
}

const Colours = ({ of }: { of: ReturnType<typeof swatch>[] }) => (
  <ul className="m-key">{of.map((c) => <li key={c.name}><span style={c.style} aria-hidden="true" />{c.name}</li>)}</ul>
)

const Scale = ({ label, steps }: { label: string; steps: (readonly [string, string | null])[] }) => (
  <div className="m-scale">
    <span>{label}</span>
    <ol>{steps.map(([name, color]) => <li key={name}><i style={{ background: color ?? 'none' }} aria-hidden="true" />{name}</li>)}</ol>
  </div>
)
