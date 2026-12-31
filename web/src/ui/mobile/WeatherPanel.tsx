// Conditions: the weather and the light on the map, to find where to go by it: a panel at the bottom as the others, but the map above it stays free to move and its hikes to tap. The conditions, several together, with the
// mountains' shadows or without; the day, the hour, and what the colours are. Closed, it stays on the map, and
// WeatherLabel.tsx says what and for when; Turn off clears it.

import { ChevronDown, ChevronUp, Pause, Play } from 'lucide-react'
import { Fragment, useEffect, useEffectEvent, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { hhmm } from '../../data_providers/sbb/clock'
import { fogLegend } from '../../data_providers/meteoswiss/api'
import { BULLETIN_PAGE } from '../../data_providers/slf/api'
import { DANGER_COLORS } from '../../layers/avalanches'
import { fogTone } from '../../layers/fogTones'
import { SNOW_CLASSES } from '../../layers/snow'
import { SUN_ALPHA, SUN_RGB } from '../../layers/sunTile'
import { GUST_BANDS } from '../../layers/wind'
import { ShadowIcon } from '../dock/icons'
import { itemTile } from '../dock/tiles'
import { CloseIcon } from '../shared/CloseIcon'
import { Handle } from '../shared/Handle'
import { useHandle } from '../shared/useHandle'
import { useWide } from '../shared/useWide'
import { dayName, todayIso } from '../shared/dates'
import { sunTimes, SWISS_MIDDLE } from '../shared/sun'
import { DAY_HOURS, NAMES, nearestHour, shortDay, weatherDays, type Condition, type MapWeather, type MapWeatherChoice } from './mapWeather'

const rgba = (c: readonly number[], alpha: number) => `rgba(${c.join(', ')}, ${alpha})`
// As the layer draws them (layers/clouds.ts)
const RAIN = 'repeating-linear-gradient(100deg, transparent 0 3px, #29579e 3px 4.5px)'
const SNOWFALL = 'radial-gradient(circle at 30% 40%, #fff 0 2px, #7389b3 2.5px, transparent 3.5px), radial-gradient(circle at 72% 65%, #fff 0 2px, #7389b3 2.5px, transparent 3.5px), #dfe6f0'
const STORM = 'linear-gradient(135deg, #616675 60%, #fff6d0 60% 70%, #616675 70%)'

/** Those with colours to explain: the weather's symbols need none */
const EXPLAINED = new Set<string>(['sunlight', 'clouds', 'fog', 'snow', 'freshsnow', 'avalanches', 'wind'])
const PLAY_MS = 1400 // an hour's time on the map

/** over: on a phone, in place of what's open (a hike's card) until it's closed */
type Props = { kinds: Condition[]; value: MapWeatherChoice; onChange: (value: MapWeatherChoice) => void; shown: MapWeather; base: string; over: boolean; onClose: () => void; onOff: () => void }

export function WeatherPanel({ kinds, value, onChange, shown, base, over, onClose, onOff }: Props) {
  const { conditions, shadow, day } = value
  const { hour, hours } = shown
  const time = hour ?? nearestHour(DAY_HOURS, value.minutes)! // nothing on that goes by the hour (the snow, the avalanches): they stay, greyed out
  const today = todayIso()
  // Play: the day hour by hour, each once it's there, to the last one
  const [playing, setPlaying] = useState(false)
  const next = hour === null ? undefined : hours.find((h) => h > hour)
  if (playing && next === undefined) setPlaying(false)
  const step = useEffectEvent(() => next !== undefined && onChange({ ...value, minutes: next * 60 }))
  useEffect(() => {
    if (!playing || shown.fetching) return
    const timer = window.setTimeout(step, PLAY_MS)
    return () => window.clearTimeout(timer)
  }, [playing, hour, shown.fetching])
  const play = () => {
    if (!playing && next === undefined) onChange({ ...value, minutes: hours[0] * 60 }) // at the end: again from the start
    setPlaying(!playing)
  }
  // Its height, for what stands above it (mobile.css): with the legend's, which changes
  const panel = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const root = document.documentElement
    const watch = new ResizeObserver(() => panel.current && root.style.setProperty('--m-weather-h', `${panel.current.offsetHeight}px`))
    watch.observe(panel.current!)
    return () => {
      watch.disconnect()
      root.style.removeProperty('--m-weather-h')
    }
  }, [])
  // Escape closes it wherever the focus is (the button that opened it, the map), but while typing: heard on the document, after what's on top
  // (sheets, dialogs: the window's capture phase) and before the card behind it (the window). Not while it's hidden, as in drawing
  const escape = useEffectEvent((e: KeyboardEvent) => {
    if (e.key !== 'Escape' || (e.target as Element | null)?.closest?.('input, textarea, select') || !panel.current?.checkVisibility({ visibilityProperty: true })) return
    e.stopImmediatePropagation()
    onClose()
  })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => escape(e)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])
  const wide = useWide()
  const drag = useHandle({ what: '.m-weather', onDown: onClose })
  const days = weatherDays(today)
  return (
    <section ref={panel} className={`m-weather${over ? ' over' : ''}`} aria-label="Conditions on the map">
      <header className={wide ? undefined : 'm-drag'} {...(wide ? {} : drag)}>
        {!wide && <Handle label="Close the conditions" onTap={onClose} />}
        <h2>Conditions</h2>
        <button type="button" className="m-weather-toggle off" onClick={onOff}>Turn off</button>
        {shown.overlays.some((id) => EXPLAINED.has(id)) && (
          <button type="button" className="m-weather-toggle" aria-expanded={value.legend} aria-controls="m-legend" onClick={() => onChange({ ...value, legend: !value.legend })}>
            Legend {value.legend ? <ChevronDown size={18} aria-hidden="true" /> : <ChevronUp size={18} aria-hidden="true" />}
          </button>
        )}
        {wide && <button type="button" className="close pill" aria-label="Close the conditions" onClick={onClose}><CloseIcon /></button>}
      </header>
      {/* Over the tiles: the panel grows upwards, and they stay where they are */}
      <Key value={value} shown={shown} base={base} />
      {/* two rows */}
      <div className="m-weather-kinds" style={{ gridTemplateColumns: `repeat(${Math.ceil((kinds.length + 1) / 2)}, minmax(0, 1fr))` }}>
        {kinds.map((id) => {
          const { label, icon } = itemTile(id)
          return (
            <Fragment key={id}>
              <button type="button" aria-pressed={conditions.includes(id)} aria-label={label} onClick={() => onChange({ ...value, conditions: conditions.includes(id) ? conditions.filter((c) => c !== id) : [...conditions, id] })}>
                <span className="layer-row-icon" aria-hidden="true">{icon}</span>{NAMES[id] ?? label}
              </button>
              {id === 'sunlight' && (
                <button type="button" aria-pressed={shadow} onClick={() => onChange({ ...value, shadow: !shadow })}>
                  <span className="layer-row-icon" aria-hidden="true"><ShadowIcon /></span>Shadow
                </button>
              )}
            </Fragment>
          )
        })}
      </div>
      <div className="m-weather-days hours" role="group" aria-label="Hour">
        {DAY_HOURS.map((h) => <button key={h} type="button" disabled={hour === null} aria-pressed={h === time} onClick={() => { setPlaying(false); onChange({ ...value, minutes: h * 60 }) }}>{hhmm(h * 60)}</button>)}
        <button type="button" className="play" disabled={hours.length < 2} aria-label={playing ? 'Pause' : 'Play the day'} title={playing ? 'Pause' : 'Play the day'} onClick={play}>
          {playing ? <Pause size={18} aria-hidden="true" /> : <Play size={18} aria-hidden="true" />}
        </button>
      </div>
      <div className="m-weather-days" role="group" aria-label="Day">
        {days.map((d) => <button key={d} type="button" aria-pressed={d === day} aria-label={d === today ? 'Today' : dayName(d)} onClick={() => onChange({ ...value, day: d })}>{d === today ? 'Today' : shortDay(d)}</button>)}
      </div>
    </section>
  )
}

const swatch = (name: string, background: string) => ({ name, style: { background } satisfies CSSProperties })

function Key({ value: { conditions, shadow, day, legend }, shown, base }: Pick<Props, 'value' | 'shown' | 'base'>) {
  const { overlays, missing, until, loading } = shown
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
  const sun = shadow && !conditions.length && sunTimes(day, SWISS_MIDDLE.lat, SWISS_MIDDLE.lon)
  const late = missing.filter((id) => id !== 'avalanches')
  const names = late.map((id) => NAMES[id] ?? itemTile(id).label).join(', ')
  return (
    <>
      <div className="m-weather-key">
        {late.length > 0 && <p>{names}: {until && until < day ? `no forecast yet, until ${dayName(until)}` : 'no forecast for this day'}</p>}
        {missing.includes('avalanches') && <p>Avalanches: no bulletin for this day yet. <a href={BULLETIN_PAGE} target="_blank" rel="noreferrer">SLF ↗</a></p>}
        {loading && <p>Loading…</p>}
        {!conditions.length && <p>{sun ? `Sunrise ${hhmm(sun.rise)}, sunset ${hhmm(sun.set)}` : 'Pick what the map shows'}</p>}
      </div>
      {legend && overlays.some((id) => EXPLAINED.has(id)) && <div className="m-weather-key legend" id="m-legend">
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
      </div>}
    </>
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
