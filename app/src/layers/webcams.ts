// Webcams: MeteoSwiss's weather cameras and those found by the webcam crawl (data/webcam), under the stages: an
// orange tile with a white video camera for one the panel shows, a white tile with an orange one and a ↗ for one only linked.
// Orange as no base map has it over an area (green was lost on the forests); a square and a video camera, as a hike's
// photos are round with a still camera (App.css, .photo-spot). On hover its name and latest image; a click opens it in the webcam panel,
// or, for a camera we can only link (a Feratel or YouTube viewer…), its page in a new tab.

import type * as maplibregl from 'maplibre-gl'
import { webcamImage, type WebcamCollection } from '../data_providers/meteoswiss/api'
import type { CrawledWebcamCollection } from '../data_providers/webcams/api'
import { EMPTY, HIDDEN, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { stageAt } from './stages'
import { addLayer } from '../ui/map/layerOrder'
import { provideImage } from './lazyImages'

export const WEBCAMS: Overlay = { id: 'webcams', label: 'Webcams', minzoom: 0, opacity: 1 }

export const WEBCAM_COLOR = '#e85d04' // the orange of the dock icon
const SOURCE = 'webcams'
const LAYER = 'webcams'
const IMAGE = 'webcam'
const LINK_IMAGE = 'webcam-link'
const EDGE_COLOR = '#3d1a00' // the thin dark edge that sets the tiles off a pale map
/** The images are drawn at this many times their size on the map (at icon-size 1, 21 px), so they stay sharp enlarged */
export const WEBCAM_ICON_RATIO = 3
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
    cams.add(cam)
    features.push({ ...f, properties: { source: 'meteoswiss', id, name, height_m, cam, image: null, page: null, host: null } })
  }
  for (const f of crawled?.features ?? []) {
    const { id, name, cam, image, page, host } = f.properties
    if (cam && cams.has(cam)) continue
    features.push({ ...f, properties: { source: 'crawl', id, name, height_m: null, cam, image, page, host } })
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

export function addWebcams(ctx: LayerContext, events: { onSelect: (webcam: Webcam) => void }) {
  const { map, popup } = ctx
  map.addSource(SOURCE, { type: 'geojson', data: EMPTY, attribution: ATTRIBUTION })
  provideImage(map, IMAGE, cameraImage, { pixelRatio: WEBCAM_ICON_RATIO })
  provideImage(map, LINK_IMAGE, linkCameraImage, { pixelRatio: WEBCAM_ICON_RATIO })
  addLayer(map, {
    id: LAYER,
    type: 'symbol',
    source: SOURCE,
    layout: {
      ...HIDDEN,
      // as hasPicture; by value, not 'has': the tiles keep a null cam or image, so 'has' is true for every camera
      'icon-image': ['case', ['any', ['to-boolean', ['get', 'cam']], ['to-boolean', ['get', 'image']]], IMAGE, LINK_IMAGE],
      'icon-size': ['interpolate', ['linear'], ['zoom'], 7, 1, 10, 1.25, 13, 1.5],
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  })
  const skip = (e: maplibregl.MapLayerMouseEvent) => !!stageAt(map, e.point)
  hoverTooltip(
    ctx,
    [LAYER],
    (f) => {
      popup.setMaxWidth('none')
      return tooltip(webcamOf(f.properties))
    },
    { cursor: 'pointer', skip },
  )
  map.on('mouseleave', LAYER, () => popup.setMaxWidth(DEFAULT_TIP_WIDTH))
  map.on('click', LAYER, (e) => {
    const props = e.features?.[0]?.properties
    if (!props || ctx.busy() || skip(e)) return
    const webcam = webcamOf(props)
    popup.remove() // a tap shows the tooltip too: only the panel (or the page)
    if (hasPicture(webcam)) events.onSelect(webcam)
    else if (webcam.page) window.open(webcam.page, '_blank', 'noopener,noreferrer')
  })
}

export function setWebcams(map: maplibregl.Map, webcams: WebcamMapCollection) {
  setData(map, SOURCE, webcams)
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

/** A white video camera on an orange tile: a camera the panel shows */
export function cameraImage(): ImageData {
  return drawCamera(WEBCAM_COLOR, '#ffffff', false)
}

/** An orange video camera on a white tile ringed in orange, a ↗ above it: a camera only linked, its page opening in a new tab */
export function linkCameraImage(): ImageData {
  return drawCamera('#ffffff', WEBCAM_COLOR, true)
}

function drawCamera(fill: string, ink: string, link: boolean): ImageData {
  const size = 64
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  c.scale(2, 2)
  c.translate(2, 2) // the tile is drawn in 28 units, with 2 around it for its shadow
  const tile = (inset: number, color: string) => {
    c.fillStyle = color
    c.beginPath()
    c.roundRect(inset, inset, 28 - 2 * inset, 28 - 2 * inset, 7 - inset)
    c.fill()
  }
  c.shadowColor = 'rgba(0, 0, 0, 0.45)'
  c.shadowBlur = 3
  c.shadowOffsetY = 1
  tile(0, EDGE_COLOR)
  c.shadowColor = 'transparent'
  tile(0.9, link ? WEBCAM_COLOR : '#ffffff') // the ring: white round the orange tile, orange round the white one
  tile(link ? 3 : 2.5, fill)
  // the body, then the lens hood widening to the right
  const dy = link ? 3 : 0 // lower, under the arrow
  c.fillStyle = ink
  c.beginPath()
  c.roundRect(5.5, 9 + dy, 11.5, 10, 2.5)
  c.fill()
  c.beginPath()
  c.moveTo(18, 13 + dy)
  c.lineTo(22.8, 9.8 + dy)
  c.lineTo(22.8, 18.2 + dy)
  c.lineTo(18, 15 + dy)
  c.fill()
  if (link) {
    // ↗ in the top right, clear of the body
    c.strokeStyle = ink
    c.lineWidth = 1.8
    c.lineCap = 'round'
    c.lineJoin = 'round'
    c.beginPath()
    c.moveTo(17.5, 10)
    c.lineTo(22, 5.5)
    c.moveTo(18, 5.5)
    c.lineTo(22, 5.5)
    c.lineTo(22, 9.5)
    c.stroke()
  }
  return c.getImageData(0, 0, size, size)
}
