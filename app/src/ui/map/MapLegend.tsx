import * as maplibregl from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'
import { fogLegend, fogSource, cloudsLegend, cloudsSource, windLegend, windSource, type FogHour, type FogIndex, type CloudsHour, type CloudsIndex, type WindHour, type WindIndex } from '../../data_providers/meteoswiss/api'
import { CLOUD_GREY, fogTone, type FogTone } from '../../layers/fogTones'
import { SUN_ALPHA, SUN_RGB } from '../../layers/sunTile'
import { arrowImage, GUST_BANDS } from '../../layers/wind'
import { carImage } from '../../layers/carSharing'
import { centreImage } from '../../layers/centres'
import { hutImage } from '../../layers/sacHuts'
import { cameraImage, linkCameraImage } from '../../layers/webcams'
import { PLACES, placeImage } from '../../layers/places'
import { ICON_RATIO } from '../../layers/signs'
import { STOP_SYMBOLS, stopImage } from '../../layers/stops'
import { LIFT_COLOR } from '../../layers/lifts'
import { TRAIL_GRADES, trailStyle } from '../../layers/trailLines'
import { MY_HIKES_COLOR } from '../../layers/myHikes'
import { ROUTE_LINES, SNOW_LINES, WAYS } from '../../layers/sports'
import { drawSky } from '../../layers/weatherSymbols'
import { SKIES, type Sky } from '../../data_providers/meteoswiss/weather'
import { SNOW_CLASSES } from '../../layers/snow'
import { DANGER_COLORS, accidentImage } from '../../layers/avalanches'
import { FAVOURITE_COLOR } from '../../layers/stages'
import { BULLETIN_PAGE, LEVEL_NAMES, REPORTED_AVALANCHES_PAGE, WHITE_RISK_PAGE } from '../../data_providers/slf/api'
import { ACCIDENTS_PAGE, accidentsSource, fetchAccidents } from '../../data_providers/slf/accidents'
import type { Level } from '../../data_providers/swissmobility/api'
import { LEVELS } from '../shared/levels'
import { CloseIcon } from '../shared/CloseIcon'

const rgb = (c: readonly number[], alpha = 1) => `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${alpha})`
// The swatches in the colours the layers draw on this base map (layers/fogTones.ts): 2D's tiles, 3D's surfaces, the clouds
const fogSwatches = (tone: FogTone, terrain: boolean) => ({
  fog: terrain ? rgb(tone.sea) : rgb(tone.fog, tone.fogAlpha),
  overcast: terrain ? rgb(tone.deck) : `linear-gradient(135deg, ${rgb(tone.overcastLight, tone.overcastAlpha)} 30%, ${rgb(tone.overcastShade, tone.overcastAlpha)})`,
  clouds: rgb(CLOUD_GREY.map((v, k) => Math.round(255 * Math.min(1, v * tone.cloudTint[k])))),
})

const Swatch = ({ background }: { background: string }) => <span className="legend-swatch" style={{ background }} aria-hidden="true" />
/** A short stretch of line, as the map draws a route or a trail: solid, dashed or dash and dot, on a white casing if the map gives it one */
/** dash: a line's own (its dash and gap, in line widths) */
const Line = ({ color, dashed, dotted, casing, dash }: { color: string; dashed?: boolean; dotted?: boolean; casing?: boolean; dash?: number[] }) => (
  <span
    className={`legend-line${casing ? ' cased' : ''}`}
    style={{ background: dash ? `repeating-linear-gradient(90deg, ${color} 0 ${dash[0] * 3.5}px, transparent ${dash[0] * 3.5}px ${(dash[0] + dash[1]) * 3.5}px)` : dotted ? `linear-gradient(90deg, ${color} 0 8px, transparent 8px 10px, ${color} 10px 12px, transparent 12px 14px, ${color} 14px)` : dashed ? `repeating-linear-gradient(90deg, ${color} 0 6px, ${casing ? '#fff' : 'transparent'} 6px 10px)` : color }}
    aria-hidden="true"
  />
)

/** A symbol as the map draws it: the layer's own image (drawn at `ratio`× for the map, 2 unless given), at its size on the
 * map, at most 22 px tall */
function MapIcon({ draw, ratio = 2 }: { draw: () => ImageData; ratio?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  useEffect(() => {
    const image = draw()
    const c = canvas.current
    if (!c) return
    c.width = image.width
    c.height = image.height
    c.getContext('2d')?.putImageData(image, 0, 0)
    const scale = Math.min(1 / ratio, 22 / image.height)
    setSize({ w: image.width * scale, h: image.height * scale })
  }, [draw, ratio])
  return (
    <span className="legend-icon" aria-hidden="true">
      <canvas ref={canvas} style={size ? { width: size.w, height: size.h } : { visibility: 'hidden' }} />
    </span>
  )
}

const ACCIDENT_DRAW = { caught: () => accidentImage(false), dead: () => accidentImage(true) }

/** This season's avalanche accidents, with Avalanches on: nothing when there's no list, or no accident yet */
function Accidents() {
  const [retrieved, setRetrieved] = useState<string | null>(null)
  useEffect(() => {
    let gone = false
    void fetchAccidents().then((d) => {
      if (!gone && d?.features.length) setRetrieved(d.retrieved)
    })
    return () => {
      gone = true
    }
  }, [])
  if (!retrieved) return null
  return (
    <dl className="legend-section">
      <dt>Avalanche accidents this season</dt>
      <dd><MapIcon draw={ACCIDENT_DRAW.caught} />People caught</dd>
      <dd><MapIcon draw={ACCIDENT_DRAW.dead} />Someone died</dd>
      <dd className="legend-message">Where they're reported to have started: places may be inaccurate, and some accidents may be missing</dd>
      <dd className="legend-message">{accidentsSource(retrieved)}</dd>
      <dd className="legend-links">
        <a href={ACCIDENTS_PAGE} target="_blank" rel="noreferrer">SLF accident list ↗</a>
      </dd>
    </dl>
  )
}

const SKY_NAMES: Record<Sky, string> = { sun: 'Sunny', partly: 'Partly cloudy', cloud: 'Cloudy', rain: 'Rain', snow: 'Snow' }
// Each image drawer once, so the icons aren't redrawn on every render
const SKY_DRAW = Object.fromEntries(SKIES.map((s) => [s, () => drawSky(s, 40, 2)])) as Record<Sky, () => ImageData>
const PLACE_DRAW = Object.fromEntries(PLACES.map((p) => [p.id, () => placeImage(p)]))
const STOP_DRAW = Object.fromEntries(STOP_SYMBOLS.map((s) => [s.id, () => stopImage(s)]))

/** The symbols of the point layers, each when its overlay is on: what it is */
const SYMBOLS: { overlay: string; name: string; draw: () => ImageData }[] = [
  ...STOP_SYMBOLS.map((s) => ({ overlay: 'stops', name: s.label, draw: STOP_DRAW[s.id] })),
  { overlay: 'carsharing', name: 'Car sharing (Mobility)', draw: carImage },
  { overlay: 'webcams', name: 'Webcam, embedded', draw: cameraImage },
  { overlay: 'webcams', name: 'Webcam, external', draw: linkCameraImage },
  { overlay: 'huts', name: 'SAC hut', draw: hutImage },
  { overlay: 'centres', name: 'Cross-country centre', draw: centreImage },
  ...PLACES.map((p) => ({ overlay: p.id, name: p.label, draw: PLACE_DRAW[p.id] })),
]

/** The tile overlays (geo.admin.ch's layers): their legend is the layer's own image from geo.admin.ch, keyed by overlay */
const TILE_LEGENDS: { overlay: string; name: string; layer: string }[] = [
  { overlay: 'closures', name: 'Closures & detours', layer: 'ch.astra.wanderland-sperrungen_umleitungen' },
  { overlay: 'rideclosures', name: 'Route closures & detours', layer: 'ch.astra.veloland-sperrungen_umleitungen' },
  { overlay: 'steep', name: 'Slopes over 30°', layer: 'ch.swisstopo.hangneigung-ueber_30' },
  { overlay: 'dogs', name: 'Guardian dogs', layer: 'ch.bafu.alpweiden-herdenschutzhunde' },
  { overlay: 'forest', name: 'Forest', layer: 'ch.swisstopo.swisstlm3d-wald' },
  { overlay: 'trees', name: 'Tree types', layer: 'ch.bafu.landesforstinventar-waldmischungsgrad' },
  { overlay: 'vegetation', name: 'Vegetation height', layer: 'ch.bafu.landesforstinventar-vegetationshoehenmodell' },
]
const legendImage = (layer: string) => `https://api3.geo.admin.ch/static/images/legends/${layer}_en.png`

// The parks' legend on geo.admin.ch is in German: its swatches (hatched, 18×12 px at x 5, a row every 17 px from y 5)
// cut out of it, beside their names in English
const PARKS_LEGEND = legendImage('ch.bafu.schutzgebiete-paerke_nationaler_bedeutung')
const PARK_ZONES = [
  'Swiss National Park',
  'National park, core zone',
  'Regional nature park',
  'Nature discovery park, core zone',
  'National park, buffer zone',
  'Nature discovery park, transition zone',
  'National park, zones not yet set',
  'Nature discovery park, zones not yet set',
]
const ParkSwatch = ({ row }: { row: number }) => (
  <span className="legend-swatch legend-cutout" style={{ backgroundImage: `url(${PARKS_LEGEND})`, backgroundPosition: `-5px -${5 + 17 * row}px` }} aria-hidden="true" />
)

// The wildlife areas' colours (FOEN's legend, only in German there): drawn here, in English
const WILDLIFE_GREEN = '#139800'

/** The snow depth classes as ranges: "1–9 cm", the last "200+ cm", the first (none) "No snow" */
const snowRanges = SNOW_CLASSES.map(([from, color], i) => {
  const next = SNOW_CLASSES[i + 1]?.[0]
  return { color, name: from === 0 ? 'No snow' : next ? `${from}–${next - 1} cm` : `${from}+ cm` }
})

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
export type LegendClouds = { index: CloudsIndex | null; day: string; hour: CloudsHour | null }

// Clouds' swatches, as the layer draws them (layers/clouds.ts)
const RAIN_SWATCH = 'repeating-linear-gradient(100deg, transparent 0 3px, #29579e 3px 4.5px)'
const SNOW_SWATCH = 'radial-gradient(circle at 30% 40%, #fff 0 2px, #7389b3 2.5px, transparent 3.5px), radial-gradient(circle at 72% 65%, #fff 0 2px, #7389b3 2.5px, transparent 3.5px), #dfe6f0'
const SUN_SWATCH = `rgba(${SUN_RGB.join(', ')}, ${SUN_ALPHA})`
const STORM_SWATCH = 'linear-gradient(135deg, #616675 60%, #fff6d0 60% 70%, #616675 70%)'
/** What else is on the map: the routes' levels shown, the overlays on, whether there are favourites */
export type LegendLayers = { base: string; levels: Level[]; overlays: string[]; favourites: boolean; favouriteRides: string[] } // favouriteRides: the sports with one

/**
 * The map's legend: one of the map's drawers (MapDrawers, beside Layers), opened from its tab. In it the map's scale, and a section
 * for the routes (the levels shown, the favourites) and each overlay that's on (its lines, symbols or colours: ours drawn from
 * the layers' own colours and images, the map tiles' from geo.admin.ch's legends), and one
 * per weather layer that's on (Fog, Wind, Clouds, Sunlight) with the colours it draws on the map and what they stand for (the fog top, the gusts' km/h) or why
 * there's nothing (no forecast for the day), the day and hour once when the layers agree (else in each section), and
 * the sources and runs. It opens only when the person opens it, never by itself (a day without a forecast says so in it).
 */
export function MapLegend({ map, fog, wind, clouds, sunlight, terrain, layers, open, onClose }: { map: maplibregl.Map | null; fog: LegendFog | null; wind: LegendWind | null; clouds: LegendClouds | null; sunlight: LegendClouds | null; terrain: boolean; layers: LegendLayers; open: boolean; onClose: () => void }) {
  const levels = LEVELS.filter((l) => layers.levels.includes(l.id))
  const on = (id: string) => layers.overlays.includes(id)
  const swatches = fogSwatches(fogTone(layers.base), terrain)
  const fogRow = fog && fogLegend(fog.index, fog.day, fog.hour)
  const windRow = wind && windLegend(wind.index, wind.day, wind.hour)
  const cloudsRow = clouds && cloudsLegend(clouds.index, clouds.day, clouds.hour)
  const sunRow = sunlight && cloudsLegend(sunlight.index, sunlight.day, sunlight.hour)
  const whens = [...new Set([fogRow?.when, windRow?.when, cloudsRow?.when, sunRow?.when].filter((w): w is string => !!w))]
  const shared = whens.length <= 1
  const own = (when: string | null) => (!shared && when ? <dd className="legend-when">{when}</dd> : null)
  return (
      <figure id="map-legend-key" className="legend-key drawer-panel" inert={!open}>
        <figcaption className="legend-head">
          <span className="legend-title">Legend</span>
          <button type="button" className="close pill" aria-label="Close the legend" onClick={onClose}><CloseIcon /></button>
        </figcaption>
        <div className="drawer-scroll">
        {(fog || wind || clouds || sunlight) && <p className="legend-day">{shared ? whens[0] ?? 'No forecast' : 'Forecast'}</p>}
        {fogRow && (
          <dl className="legend-section">
            <dt>Fog</dt>
            {own(fogRow.when)}
            {fogRow.top && (
              <dd><Swatch background={swatches.fog} />{terrain ? 'Sea of fog' : 'Under fog'}, top {fogRow.top}</dd>
            )}
            {fogRow.overcast && (
              <dd><Swatch background={swatches.overcast} />{fogRow.overcast === 'mostly' ? 'Overcast' : 'Overcast in places'}</dd>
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
                )).concat(<dd key="arrow"><MapIcon draw={arrowImage} />Wind, the way it blows (longer when stronger)</dd>)
              : <dd className="legend-message">{windRow.message && windRow.message[0].toUpperCase() + windRow.message.slice(1)}</dd>}
          </dl>
        )}
        {cloudsRow && (
          <dl className="legend-section">
            <dt>Clouds</dt>
            {own(cloudsRow.when)}
            {cloudsRow.when ? (
              <>
                <dd><Swatch background={RAIN_SWATCH} />Rain{clouds?.hour?.max_rain_mm ? `, up to ${clouds.hour.max_rain_mm} mm/h` : ': none'}</dd>
                <dd><Swatch background={SNOW_SWATCH} />Snow{clouds?.hour?.max_snow_mm ? `, up to ${clouds.hour.max_snow_mm} mm/h (water)` : ': none'}</dd>
                <dd><Swatch background={swatches.clouds} />Clouds, thicker where the cover is</dd>
                <dd><Swatch background={STORM_SWATCH} />Thunderstorm{clouds?.hour?.storm ? ', flashes' : ': none'}</dd>
                <dd className="legend-message">A model forecast, not radar: the darker the cloud, the harder it rains or snows. In 3D, tilted, it falls from the clouds</dd>
              </>
            ) : <dd className="legend-message">{cloudsRow.message && cloudsRow.message[0].toUpperCase() + cloudsRow.message.slice(1)}</dd>}
          </dl>
        )}
        {sunRow && (
          <dl className="legend-section">
            <dt>Sunlight</dt>
            {own(sunRow.when)}
            {sunRow.when ? (
              <>
                <dd><Swatch background={SUN_SWATCH} />Sun, between the clouds and above the fog</dd>
                <dd className="legend-message">Brighter where the sky is clearer, fainter when the sun is low; none after sunset</dd>
              </>
            ) : <dd className="legend-message">{sunRow.message && sunRow.message[0].toUpperCase() + sunRow.message.slice(1)}</dd>}
          </dl>
        )}
        {(levels.length > 0 || layers.favourites) && (
          <dl className="legend-section">
            <dt>Routes</dt>
            {levels.map((l) => <dd key={l.id}><Line color={l.color} dashed={l.dashed} />{l.label}</dd>)}
            {layers.favourites && <dd><Line color={FAVOURITE_COLOR} />Favourite: outlined, close up a ★ on its number</dd>}
          </dl>
        )}
        {on('my-hikes') && (
          <dl className="legend-section">
            <dt>My Hikes</dt>
            <dd><Line color={MY_HIKES_COLOR} dashed casing />A hike of yours</dd>
          </dl>
        )}
        {ROUTE_LINES.filter((l) => on(l.id)).map((l) => (
          <dl key={l.id} className="legend-section">
            <dt>{l.label}</dt>
            <dd><Line color={l.color} />Paved</dd>
            {l.ways?.map((w) => <dd key={w}><Line color={l.color} dash={WAYS[w].dash} />{WAYS[w].label}</dd>)}
            {layers.favouriteRides.includes(l.id) && <dd><Line color={FAVOURITE_COLOR} />Favourite: outlined</dd>}
          </dl>
        ))}
        {SNOW_LINES.some((l) => on(l.id)) && (
          <dl className="legend-section">
            <dt>Snow trails</dt>
            {SNOW_LINES.filter((l) => on(l.id)).map((l) => <dd key={l.id}><Line color={l.color} dotted={!!l.dash} />{l.label}</dd>)}
          </dl>
        )}
        {on('lifts') && (
          <dl className="legend-section">
            <dt>Lifts</dt>
            <dd><Line color={LIFT_COLOR} casing />Cable car, gondola</dd>
            <dd><Line color={LIFT_COLOR} dashed casing />Chairlift</dd>
            <dd><span className="legend-station" aria-hidden="true" />Station</dd>
          </dl>
        )}
        {SYMBOLS.some((s) => on(s.overlay)) && (
          <dl className="legend-section">
            <dt>Symbols</dt>
            {SYMBOLS.filter((s) => on(s.overlay)).map((s) => <dd key={s.name}><MapIcon draw={s.draw} ratio={ICON_RATIO} />{s.name}</dd>)}
          </dl>
        )}
        {on('weather') && (
          <dl className="legend-section">
            <dt>Weather</dt>
            {SKIES.map((s) => <dd key={s}><MapIcon draw={SKY_DRAW[s]} />{SKY_NAMES[s]}</dd>)}
            <dd className="legend-message">The number beside it: the day's highest °C</dd>
          </dl>
        )}
        {on('trails') && (
          <dl className="legend-section">
            <dt>Hiking trails</dt>
            {TRAIL_GRADES.map((g) => <dd key={g.kind}><Line color={trailStyle(layers.base)[g.color]} />{g.name}</dd>)}
          </dl>
        )}
        {on('wildlife') && (
          <dl className="legend-section">
            <dt>Wildlife areas</dt>
            <dd><Swatch background="#ff9b8d" />Rest zone, binding</dd>
            <dd><Swatch background="#ffe680" />Rest zone, recommended</dd>
            <dd><Line color={WILDLIFE_GREEN} />Path or route allowed</dd>
            <dd><Line color={WILDLIFE_GREEN} dashed />Path or route with restrictions</dd>
          </dl>
        )}
        {on('parks') && (
          <dl className="legend-section">
            <dt>Swiss Parks</dt>
            {PARK_ZONES.map((name, i) => <dd key={name}><ParkSwatch row={i} />{name}</dd>)}
          </dl>
        )}
        {TILE_LEGENDS.filter((t) => on(t.overlay)).map((t) => (
          <dl key={t.overlay} className="legend-section">
            <dt>{t.name}</dt>
            <dd><img className="legend-image" src={legendImage(t.layer)} alt={`${t.name}: legend`} loading="lazy" /></dd>
          </dl>
        ))}
        {on('snow') && (
          <dl className="legend-section">
            <dt>Snow depth</dt>
            {snowRanges.map((c) => <dd key={c.name}><Swatch background={c.color} />{c.name}</dd>)}
          </dl>
        )}
        {on('freshsnow') && (
          <dl className="legend-section">
            <dt>Fresh snow</dt>
            {snowRanges.map((c) => <dd key={c.name}><Swatch background={c.color} />{c.name === 'No snow' ? 'No fresh snow' : c.name}</dd>)}
            <dd className="legend-message">Measured at 07:00, over the 24 hours before: not a forecast for the hiking day</dd>
          </dl>
        )}
        {on('avalanches') && (
          <dl className="legend-section">
            <dt>Avalanche danger</dt>
            {LEVEL_NAMES.slice(1).map((name, i) => <dd key={name}><Swatch background={DANGER_COLORS[i + 1]} />{i + 1} · {name}</dd>)}
            <dd className="legend-message">AM and PM: the morning's and the afternoon's danger, where they differ; the colour is the higher one's</dd>
            <dd className="legend-links">
              <a href={BULLETIN_PAGE} target="_blank" rel="noreferrer">SLF bulletin ↗</a>
              <a href={WHITE_RISK_PAGE} target="_blank" rel="noreferrer">White Risk ↗</a>
              <a href={REPORTED_AVALANCHES_PAGE} target="_blank" rel="noreferrer" title="Avalanches people have reported, not verified by the SLF">Reported avalanches ↗</a>
            </dd>
          </dl>
        )}
        {on('avalanches') && <Accidents />}
        {map && (
          <dl className="legend-section">
            <dt>Scale</dt>
            <dd><Scale map={map} /></dd>
          </dl>
        )}
        {(fog || wind || clouds || sunlight) && <div className="legend-sources">
          {fog && <p>{fog.index ? fogSource(fog.index) : 'Fog: MeteoSwiss (ICON-CH1, ICON-CH2)'}</p>}
          {wind && <p>{wind.index ? windSource(wind.index) : 'Wind: MeteoSwiss (ICON-CH1, ICON-CH2)'}</p>}
          {clouds && <p>{clouds.index ? cloudsSource(clouds.index) : 'Clouds: MeteoSwiss (ICON-CH1, ICON-CH2)'}</p>}
          {sunlight && !clouds && <p>{sunlight.index ? cloudsSource(sunlight.index) : 'Clouds: MeteoSwiss (ICON-CH1, ICON-CH2)'}</p>}
        </div>}
        </div>
      </figure>
  )
}
