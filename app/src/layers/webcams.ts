// Weather cameras (MeteoSwiss): a green dot with a white camera per camera, under the stages. On hover its
// name, height and latest panorama; a click opens it in the webcam panel.

import type maplibregl from 'maplibre-gl'
import { webcamImage, type WebcamCollection, type WebcamProperties } from '../data_providers/meteoswiss/api'
import { EMPTY, HIDDEN, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { STAGES_BOTTOM, stageAt } from './stages'

export const WEBCAMS: Overlay = { id: 'webcams', label: 'Webcams', minzoom: 0, opacity: 1 }

export const WEBCAM_COLOR = '#2fa36b' // the green of the dock icon
const SOURCE = 'webcams'
const LAYER = 'webcams'
const IMAGE = 'webcam'
const ATTRIBUTION = '© MeteoSwiss'
const TIP_WIDTH = 360 // px: the panorama strip is ~990×150
const DEFAULT_TIP_WIDTH = '240px' // MapLibre's

export function addWebcams(ctx: LayerContext, events: { onSelect: (webcam: WebcamProperties) => void }) {
  const { map, popup } = ctx
  map.addSource(SOURCE, { type: 'geojson', data: EMPTY, attribution: ATTRIBUTION })
  map.addImage(IMAGE, cameraImage(), { pixelRatio: 2 })
  map.addLayer(
    {
      id: LAYER,
      type: 'symbol',
      source: SOURCE,
      layout: {
        ...HIDDEN,
        'icon-image': IMAGE,
        'icon-size': ['interpolate', ['linear'], ['zoom'], 7, 1.1, 12, 1.4],
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    },
    STAGES_BOTTOM,
  )
  const skip = (e: maplibregl.MapLayerMouseEvent) => !!stageAt(map, e.point)
  hoverTooltip(
    ctx,
    [LAYER],
    (f) => {
      popup.setMaxWidth('none')
      return tooltip(f.properties as WebcamProperties)
    },
    { cursor: 'pointer', skip },
  )
  map.on('mouseleave', LAYER, () => popup.setMaxWidth(DEFAULT_TIP_WIDTH))
  map.on('click', LAYER, (e) => {
    const webcam = e.features?.[0]?.properties as WebcamProperties | undefined
    if (webcam && !ctx.planning() && !skip(e)) events.onSelect(webcam)
  })
}

export function setWebcams(map: maplibregl.Map, webcams: WebcamCollection) {
  setData(map, SOURCE, webcams)
}

export function showWebcams(map: maplibregl.Map, visible: boolean) {
  show(map, LAYER, visible)
}

function tooltip({ name, height_m, cam }: WebcamProperties): HTMLElement {
  const root = tip(name, `MeteoSwiss webcam${height_m != null ? `, ${height_m} m` : ''} · click to open`)
  const img = document.createElement('img')
  img.src = webcamImage(cam)
  img.alt = `Latest panorama from ${name}`
  img.width = TIP_WIDTH
  img.height = Math.round((TIP_WIDTH * 150) / 987)
  img.className = 'webcam-strip'
  root.append(img)
  return root
}

/** A white camera on a green dot, 28 px for a 14 px icon */
function cameraImage(): ImageData {
  const size = 28
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(14, 14, 13.5, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = WEBCAM_COLOR
  c.beginPath()
  c.arc(14, 14, 12, 0, Math.PI * 2)
  c.fill()
  // the body, the viewfinder bump, then the lens cut out
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.roundRect(6.5, 10, 15, 10, 2)
  c.fill()
  c.fillRect(10.5, 8, 5, 3)
  c.fillStyle = WEBCAM_COLOR
  c.beginPath()
  c.arc(14, 15, 3.2, 0, Math.PI * 2)
  c.fill()
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.arc(14, 15, 1.6, 0, Math.PI * 2)
  c.fill()
  return c.getImageData(0, 0, size, size)
}
