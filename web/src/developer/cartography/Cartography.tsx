// The map's symbols, lines and washes on one page, flat (2D): cut from a map with the app's own layers on it
// (specimenMap.ts), so it can't show anything but what the app draws. Linked from ☰ → Developer, opened with #cartography
// (main.tsx). Listed in doc/cartography.md too. The interface's elements have a page of their own, #ui (developer/ui).

import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import '../../ui/App.css'
import '../ui/gallery.css'
import './cartography.css'
import { BASE_MAPS } from '../../basemap/basemaps'
import { cloudNoise, fogPixel } from '../../layers/fogTile'
import { fogTone } from '../../layers/fogTones'
import { OVERLAYS } from '../../layers/overlays'
import { SNOW_CLASSES, snowPixels } from '../../layers/snow'
import { sunPixel } from '../../layers/sunTile'
import { GUST_BANDS, gustPixels } from '../../layers/wind'
import { LABELS, LAYER_ORDER, TOWN_NAMES } from '../../ui/map/layerOrder'
import { START_SVG } from '../../ui/map/MapView'
import { PERSON, wedge } from '../../ui/panorama/usePanorama'
import { AREA_GROUPS, CELL, LINE_GROUPS, NARROW, SAMPLES, SYMBOL_GROUPS, ZOOMS, type Sample, type SampleGroup } from './samples'
import { cellAt, drawSheets, type Sheet } from './specimenMap'

const slug = (name: string) => `carto-${name.toLowerCase().replaceAll(/[^a-z]+/g, '-')}`
const GROUPS = [...LINE_GROUPS.map((g) => g.name), ...SYMBOL_GROUPS.map((g) => g.name), 'Markers', ...AREA_GROUPS.map((g) => g.name), 'Washes', 'Map tiles', 'Base maps', 'Drawing order']
const BASES = BASE_MAPS.filter((b) => b.tiles || b.id === 'light')

type Text = { name: string; about?: string; code?: string } // its name, what it is, where its code is (under web/src/)
function Item({ children, name, about, code }: Text & { children: ReactNode }) {
  return <div className="ui-item"><h3>{name}</h3>{about && <p>{about}</p>}{children}{code && <code>{code}</code>}</div>
}

function Group({ name, about, children }: { name: string; about: string; children: ReactNode }) {
  return (
    <section className="ui-group">
      <h2 id={slug(name)}>{name}</h2>
      <p className="ui-lead">{about}</p>
      {children}
    </section>
  )
}

/** A canvas painted, and sized, by `draw` */
function Drawn({ draw, title }: { draw: (canvas: HTMLCanvasElement) => void; title?: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (ref.current) draw(ref.current)
  }, [draw])
  return <canvas ref={ref} role={title ? 'img' : undefined} aria-label={title} />
}

/** A sample's cell, cut out of a zoom's sheet */
function Cut({ sheet, i, w }: { sheet: Sheet; i: number; w: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const { canvas: from, ratio } = sheet
    const { x, y } = cellAt(i)
    canvas.width = Math.round(w * ratio)
    canvas.height = Math.round(CELL.h * ratio)
    canvas.getContext('2d')!.drawImage(from, (x + (CELL.w - w) / 2) * ratio, y * ratio, w * ratio, CELL.h * ratio, 0, 0, canvas.width, canvas.height)
  }, [sheet, i, w])
  return <canvas ref={ref} style={{ width: w, height: CELL.h }} aria-hidden="true" />
}

function Specimen({ sample, sheets, narrow }: { sample: Sample; sheets: Record<number, Sheet>; narrow?: boolean }) {
  const w = narrow ? NARROW : CELL.w
  return (
    <Item name={sample.name} about={sample.about} code={sample.code}>
      <div className="carto-zooms">
        {ZOOMS.map((zoom) => (
          <figure key={zoom}>
            <div className="carto-cell" style={{ width: w, height: CELL.h }}>
              {zoom < sample.from ? `from ${sample.from}` : sheets[zoom] && <Cut sheet={sheets[zoom]} i={SAMPLES.indexOf(sample)} w={w} />}
            </div>
            <figcaption>zoom {zoom}</figcaption>
          </figure>
        ))}
      </div>
    </Item>
  )
}

const Specimens = ({ groups, sheets }: { groups: SampleGroup[]; sheets: Record<number, Sheet> }) =>
  groups.map((g) => (
    <Group key={g.name} name={g.name} about={g.about}>
      <div className="ui-items">{g.samples.map((s) => <Specimen key={s.name} sample={s} sheets={sheets} narrow={g.narrow} />)}</div>
    </Group>
  ))

// The markers: elements MapLibre keeps in place on the map, in the classes the app gives them
const MARKERS: (Text & { html: string; tall?: boolean })[] = [
  { name: 'Ends of the hike', about: 'A and B, on the open hike.', code: 'ui/map/MapView.tsx', html: '<div style="display:flex;gap:10px"><div class="endpoint">A</div><div class="endpoint">B</div></div>' },
  { name: 'Drawn hike’s points', about: 'Start, points, a handle to add one, end.', code: 'ui/map/MapView.tsx, ui/styles/drawing.css', html: `<div style="display:flex;align-items:center;gap:10px"><div class="waypoint start">${START_SVG}</div><div class="waypoint"></div><div class="waypoint-handle"></div><div class="waypoint end"></div></div>` },
  { name: 'Stop of a drawn hike', code: 'layers/myHikes.ts', html: '<div class="stop-pin"></div>' },
  { name: 'Place found', about: 'Picked in the search.', code: 'ui/map/MapView.tsx', html: '<div class="search-pin"></div>' },
  { name: 'Point of the profile', about: 'Under the pointer on the elevation profile.', code: 'ui/map/MapView.tsx', html: '<div class="profile-pin"></div>' },
  { name: 'Panorama', about: 'Where from, and what is in view.', code: 'ui/panorama/usePanorama.ts', tall: true, html: `<div class="panorama-marker"><svg class="panorama-wedge" viewBox="0 0 120 120" aria-hidden="true"><path d="${wedge(60)}"/></svg>${PERSON}</div>` },
]

/** Paints a wash's pixels, `w` × `h`, stretched over the tile as the map stretches its cells */
const paint = (w: number, h: number, pixels: Uint8ClampedArray<ArrayBuffer>) => (canvas: HTMLCanvasElement) => {
  canvas.width = w
  canvas.height = h
  canvas.getContext('2d')!.putImageData(new ImageData(pixels, w), 0, 0)
}
const perPixel = (w: number, h: number, colour: (x: number, y: number) => number[]) =>
  paint(w, h, new Uint8ClampedArray(Array.from({ length: w * h }, (_, i) => colour((i % w) / w, Math.floor(i / w) / h)).flat()))
const strip = (values: number[]) => ({ box: { west: 0, south: 0, east: 1, north: 1, width: values.length, height: 1 }, values: Uint8Array.from(values) })
const SNOW_STEP = 5 // cm a unit: 200 cm and more fit a byte
const snow = strip(SNOW_CLASSES.map(([cm]) => Math.ceil(cm / SNOW_STEP)))
const gusts = strip(GUST_BANDS.map(([from]) => from))
const SNOW_WASH = paint(SNOW_CLASSES.length, 1, snowPixels({ box: snow.box, step_cm: SNOW_STEP, values: snow.values }))
const GUST_WASH = paint(GUST_BANDS.length, 1, gustPixels({ box: gusts.box, gust: gusts.values, speed: gusts.values, from: gusts.values }))
const SUN_WASH = perPixel(256, 1, (x) => sunPixel(x))
const noiseAt = (x: number, y: number) => cloudNoise(7 + 1.4 * x, 47 - 0.5 * y) // ~100 km across
const washes = (base: string): (Text & { draw: (c: HTMLCanvasElement) => void })[] => [
  { name: 'Snow depth', about: `The model’s: clear without snow, then from ${SNOW_CLASSES.slice(1).map(([cm]) => cm).join(', ')} cm.`, code: 'layers/snow.ts', draw: SNOW_WASH },
  { name: 'Gusts', about: `Clear ${GUST_BANDS[0][2]} km/h, then ${GUST_BANDS.slice(1).map((b) => b[2]).join(', ')}.`, code: 'layers/wind.ts', draw: GUST_WASH },
  { name: 'Sea of fog', about: 'Fades out where the ground reaches its top (here to the right). Its grey is the base map’s.', code: 'layers/fog.ts, layers/fogTones.ts', draw: perPixel(256, 128, (x, y) => fogPixel(700 + 600 * x, { fog: 1, top_m: 1200, overcast: 0 }, 'all', noiseAt(x, y), fogTone(base))) },
  { name: 'Overcast', about: 'Cloud from above, in patches.', code: 'layers/fog.ts, layers/fogTones.ts', draw: perPixel(256, 128, (x, y) => fogPixel(700, { fog: 0, top_m: 0, overcast: 1 }, 'all', noiseAt(x, y), fogTone(base))) },
  { name: 'Sunlight', about: 'From cloudy to clear, left to right.', code: 'layers/sunSpots.ts', draw: SUN_WASH },
]

// The overlays that are geo.admin.ch's tiles, each where it has something to show: a tile (z, x, y)
type Tile = [number, number, number]
const ELSEWHERE: Record<string, Tile> = {
  closures: [10, 534, 361], rideclosures: [10, 536, 361], snowshoeroutes: [10, 535, 360], skiroutes: [10, 535, 360], steep: [11, 1070, 728], wildlife: [10, 532, 362], dogs: [10, 537, 361], parks: [10, 531, 359], forest: [10, 534, 360],
  trees: [10, 534, 359], vegetation: [10, 534, 360], cantons: [10, 533, 358],
}
const HERE: Tile = [10, 534, 361] // the Bernese Oberland
const WORLD = 20037508.342789244 // half the width of the Web Mercator square, m
const tileUrl = (template: string, [z, x, y]: Tile) => {
  const size = (2 * WORLD) / 2 ** z
  const box = [x * size - WORLD, WORLD - (y + 1) * size, (x + 1) * size - WORLD, WORLD - y * size]
  return template.replace('{z}', `${z}`).replace('{x}', `${x}`).replace('{y}', `${y}`).replace('{bbox-epsg-3857}', box.join(','))
}
const TILES = OVERLAYS.filter((o) => o.tiles)
/** A base map's tile; the light one is a vector map, so its plain ground */
function Ground({ base, at }: { base: string; at: Tile }) {
  const tiles = BASE_MAPS.find((b) => b.id === base)?.tiles
  return tiles ? <img src={tileUrl(tiles, at)} alt="" loading="lazy" /> : null
}

export default function Cartography() {
  const [base, setBase] = useState('light')
  const [sheets, setSheets] = useState<Record<number, Sheet>>({})
  useEffect(() => {
    document.getElementById('splash')?.remove() // index.html's: no map here to fade it out
    document.title = 'Walter: cartography'
  }, [])
  useEffect(() => drawSheets(base, (zoom, sheet) => setSheets((all) => ({ ...all, [zoom]: sheet }))), [base])
  return (
    <div className="ui-gallery">
      <div className="ui-page">
        <nav className="ui-nav" aria-label="Groups">
          {GROUPS.map((g) => (
            <a key={g} href={`#${slug(g)}`} onClick={(e) => {
              e.preventDefault() // the address stays #cartography
              document.getElementById(slug(g))?.scrollIntoView({ behavior: 'smooth' })
            }}>{g}</a>
          ))}
        </nav>
        <main>
          <h1>Cartography</h1>
          <p className="ui-lead">What Walter draws on the map, flat, by the app’s own layers: each at zooms {ZOOMS.join(', ')}, at its size on the map. The list is in doc/cartography.md.</p>
          <div className="carto-bases" role="group" aria-label="Base map">
            {BASES.map((b) => <button key={b.id} type="button" aria-pressed={base === b.id} onClick={() => setBase(b.id)}>{b.label}</button>)}
          </div>

          <Specimens groups={LINE_GROUPS} sheets={sheets} />
          <Specimens groups={SYMBOL_GROUPS} sheets={sheets} />

          <Group name="Markers" about="What the visitor is acting on. Always over the map, at the same size at every zoom.">
            <div className="ui-items">
              {MARKERS.map(({ html, tall, ...text }) => <Item key={text.name} {...text}><div className={`carto-ground${tall ? ' tall' : ''}`} dangerouslySetInnerHTML={{ __html: html }} /></Item>)}
            </div>
          </Group>

          <Specimens groups={AREA_GROUPS} sheets={sheets} />
          <Group name="Washes" about="The forecast’s colours over the land, under the routes: see-through, so the map can be read.">
            <Washes base={base} />
          </Group>
          <Group name="Map tiles" about="geo.admin.ch’s own layers, see-through over the base map, each where it has something to show.">
            <div className="ui-items">
              {TILES.map((o) => {
                const at = ELSEWHERE[o.id] ?? HERE
                return (
                  <Item key={o.id} name={o.label} about={`From zoom ${o.minzoom}, ${Math.round(100 * o.opacity)}% opaque.`}>
                    <div className="carto-tile"><Ground base={base} at={at} /><img src={tileUrl(o.tiles!, at)} alt={o.label} style={{ opacity: o.opacity }} loading="lazy" /></div>
                  </Item>
                )
              })}
            </div>
          </Group>
          <Group name="Base maps" about="Under everything: Lungern and its lake on each, as on their buttons in Layers.">
            <div className="ui-items">
              {BASE_MAPS.map((b) => <Item key={b.id} name={b.label}><div className="carto-tile"><img src={b.preview} alt={b.label} loading="lazy" /></div></Item>)}
            </div>
          </Group>
          <Group name="Drawing order" about="Every layer’s id, the topmost first (ui/map/layerOrder.ts).">
            <ol className="carto-order">
              {LAYER_ORDER.toReversed().map((id) => <li key={id}>{id === LABELS ? <strong>the base map’s minor names</strong> : id === TOWN_NAMES ? <strong>the base map’s towns and villages</strong> : <code>{id}</code>}</li>)}
            </ol>
          </Group>
        </main>
      </div>
    </div>
  )
}

function Washes({ base }: { base: string }) {
  const all = useMemo(() => washes(base), [base])
  return (
    <div className="ui-items">
      {all.map(({ draw, ...text }) => <Item key={text.name} {...text}><div className="carto-tile wash"><Ground base={base} at={HERE} /><Drawn draw={draw} title={text.name} /></div></Item>)}
    </div>
  )
}
