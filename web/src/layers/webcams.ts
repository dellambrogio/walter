// Webcams: MeteoSwiss's weather cameras and those found by the webcam crawl (data/webcam), under the stages: a
// dot with a white video camera, in the colour of what there is to see (signs.ts), for one the panel shows; outlined, with a ↗,
// for one only linked. A video camera, as a hike's photos have a still one (App.css, .photo-spot). On hover its name and latest image; a click opens it in the webcam panel,
// or, for a camera we can only link (a Feratel or YouTube viewer…), its page in a new tab.
// Zoomed out the best ones show, spread over the map, and more on the way in: each from a zoom of its own (data/webcam/levels.py),
// whatever else is on the map, so none comes and goes. The one open in the panel always shows.

import type * as maplibregl from 'maplibre-gl'
import { webcamImage, type WebcamCollection } from '../data_providers/meteoswiss/api'
import type { CrawledWebcamCollection } from '../data_providers/webcams/api'
import { EMPTY, HIDDEN, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { addLayer } from '../ui/map/layerOrder'
import { provideImage } from './lazyImages'
import { FAMILIES, ICON_RATIO, SIGN_SIZE, signImage } from './signs'

export const WEBCAMS: Overlay = { id: 'webcams', label: 'Webcams', minzoom: 0, opacity: 1 }

export const WEBCAM_COLOR = FAMILIES.see
const SOURCE = 'webcams'
const LAYER = 'webcams'
const IMAGE = 'webcam'
const LINK_IMAGE = 'webcam-link'
const ATTRIBUTION = '© MeteoSwiss, webcams: their owners'
const TIP_WIDTH = 360 // px: the panorama strip is ~990×150
const IMAGE_TIP_WIDTH = 280 // px: a camera's own image, ~4:3 or 16:9
const DEFAULT_TIP_WIDTH = '240px' // MapLibre's

/**
 * A camera on the map, from either source (flat, as map features keep their properties):
 * - MeteoSwiss's: `cam` its Roundshot panorama, `id` its station code;
 * - the crawl's: `cam` a Roundshot panorama, or `image` its latest picture, or neither: only its `page` to open.
 */
export type Webcam = {
  source: 'meteoswiss' | 'crawl'
  id: string
  name: string
  height_m: number | null
  cam: string | null
  image: string | null
  /** the zoom it shows from and its place in the order, 0 the best (the bundle's); without them it always shows */
  level?: number
  rank?: number
  page: string | null
  /** whose camera (the crawl's: its page's host) */
  host: string | null
}
export type WebcamMapCollection = GeoJSON.FeatureCollection<GeoJSON.Point, Webcam>

/** Both sources as one layer; a crawled Roundshot that MeteoSwiss has already is left out */
export function mergeWebcams(meteo: WebcamCollection | null, crawled: CrawledWebcamCollection | null): WebcamMapCollection {
  const features: WebcamMapCollection['features'] = []
  const cams = new Set<string>()
  for (const f of meteo?.features ?? []) {
    const { id, name, height_m, cam } = f.properties
    const [level, rank] = crawled?.meteoswiss?.[id] ?? []
    cams.add(cam)
    features.push({ ...f, properties: { source: 'meteoswiss', id, name, height_m, cam, image: null, page: null, host: null, level, rank } })
  }
  for (const f of crawled?.features ?? []) {
    const { id, name, cam, image, page, host, level, rank } = f.properties
    if (cam && cams.has(cam)) continue
    features.push({ ...f, properties: { source: 'crawl', id, name, height_m: null, cam, image, page, host, level, rank } })
  }
  return { type: 'FeatureCollection', features }
}

/** A feature's properties as a Webcam: the map drops the null ones */
function webcamOf(props: Record<string, unknown>): Webcam {
  const text = (key: string) => (typeof props[key] === 'string' ? (props[key] as string) : null)
  return {
    source: props.source === 'crawl' ? 'crawl' : 'meteoswiss',
    id: String(props.id),
    name: String(props.name),
    height_m: typeof props.height_m === 'number' ? props.height_m : null,
    cam: text('cam'),
    image: text('image'),
    page: text('page'),
    host: text('host'),
  }
}

/** Whether the panel can show it (a panorama or an image), else it's a link */
export function hasPicture(w: Webcam): boolean {
  return !!(w.cam || w.image)
}

/** The camera's sign on the map */
export const webcamSign = (w: Webcam) => (hasPicture(w) ? IMAGE : LINK_IMAGE)

export function addWebcams(ctx: LayerContext, events: { onSelect: (webcam: Webcam) => void }) {
  const { map, popup } = ctx
  map.addSource(SOURCE, { type: 'geojson', data: EMPTY, attribution: ATTRIBUTION })
  provideImage(map, IMAGE, cameraImage, { pixelRatio: ICON_RATIO })
  provideImage(map, LINK_IMAGE, linkCameraImage, { pixelRatio: ICON_RATIO })
  addLayer(map, {
    id: LAYER,
    type: 'symbol',
    source: SOURCE,
    filter: shownFrom(null),
    layout: {
      ...HIDDEN,
      // as hasPicture; by value, not 'has': the tiles keep a null cam or image, so 'has' is true for every camera
      'icon-image': ['case', ['any', ['to-boolean', ['get', 'cam']], ['to-boolean', ['get', 'image']]], IMAGE, LINK_IMAGE],
      'icon-size': SIGN_SIZE.place,
      'icon-allow-overlap': true,
      'symbol-sort-key': ['-', ['coalesce', ['get', 'rank'], 0]], // where two touch, the better one on top
    },
  })
  hoverTooltip(
    ctx,
    [LAYER],
    (f) => {
      popup.setMaxWidth('none')
      return tooltip(webcamOf(f.properties))
    },
    { cursor: 'pointer' },
  )
  map.on('mouseleave', LAYER, () => popup.setMaxWidth(DEFAULT_TIP_WIDTH))
  map.on('click', LAYER, (e) => {
    const props = e.features?.[0]?.properties
    if (!props || ctx.busy()) return
    const webcam = webcamOf(props)
    popup.remove() // a tap shows the tooltip too: only the panel (or the page)
    if (hasPicture(webcam)) events.onSelect(webcam)
    else if (webcam.page) window.open(webcam.page, '_blank', 'noopener,noreferrer')
  })
}

export function setWebcams(map: maplibregl.Map, webcams: WebcamMapCollection) {
  setData(map, SOURCE, webcams)
}

/** The cameras of this zoom's level and those before it, and the open one at any zoom. In 3D the zoom is each tile's,
 *  so towards the horizon there are fewer. */
function shownFrom(open: Webcam | null): maplibregl.FilterSpecification {
  const level: maplibregl.ExpressionSpecification = ['<=', ['coalesce', ['get', 'level'], 0], ['zoom']]
  if (!open) return level
  return ['any', level, ['all', ['==', ['get', 'source'], open.source], ['==', ['get', 'id'], open.id]]]
}

/** The camera open in the panel stays on the map at every zoom */
export function setOpenWebcam(map: maplibregl.Map, open: Webcam | null) {
  if (map.getLayer(LAYER)) map.setFilter(LAYER, shownFrom(open))
}

export function showWebcams(map: maplibregl.Map, visible: boolean) {
  show(map, LAYER, visible)
}

function tooltip(w: Webcam): HTMLElement {
  const what =
    w.source === 'meteoswiss'
      ? `MeteoSwiss webcam${w.height_m != null ? `, ${w.height_m} m` : ''}`
      : `Webcam · ${(w.host ?? '').replace(/^www\./, '')}`
  const root = tip(w.name, `${what} · ${hasPicture(w) ? 'click to open' : 'click to open its page ↗'}`)
  if (w.cam) {
    const img = document.createElement('img')
    img.src = webcamImage(w.cam)
    img.alt = `Latest panorama from ${w.name}`
    img.width = TIP_WIDTH
    img.height = Math.round((TIP_WIDTH * 150) / 987)
    img.className = 'webcam-strip'
    root.append(img)
  } else if (w.image) {
    const img = document.createElement('img')
    img.src = w.image
    img.alt = `Latest image from ${w.name}`
    img.width = IMAGE_TIP_WIDTH
    img.className = 'webcam-shot'
    img.referrerPolicy = 'no-referrer'
    img.onerror = () => img.remove() // a camera that's down: just its name
    root.append(img)
  }
  return root
}

/** A video camera: a camera the panel shows */
export const cameraImage = (): ImageData =>
  signImage(WEBCAM_COLOR, { fill: ['M3.5 6.5h10a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-10a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2z', 'M17 10.8 22.5 7v10L17 13.2z'] })

/** A video camera, a ↗ above it, outlined: a camera only linked, its page opening in a new tab */
export const linkCameraImage = (): ImageData =>
  signImage(WEBCAM_COLOR, {
    fill: ['M3.5 9h9a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2z', 'M16 13l5-3v8.5l-5-3z', 'M15.5 2H22v6.5h-2V5.4l-3.8 3.8-1.4-1.4L18.6 4h-3.1z'],
  }, true)
