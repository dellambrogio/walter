// Car sharing (sharedmobility.ch): a red dot per Mobility station, under the stages, with its name on hover;
// a click opens the station on mobility.ch, with its cars and which are free, to book (on the hiking day, if one
// is chosen).
// From zoom 8 a dot, from zoom 11 a dot with a white car in it.

import type maplibregl from 'maplibre-gl'
import type { CarSharingCollection, CarSharingProperties } from '../data_providers/sharedmobility/api'
import { EMPTY, HIDDEN, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { STAGES_BOTTOM, stageAt } from './stages'

export const CAR_SHARING: Overlay = { id: 'carsharing', label: 'Car sharing', minzoom: 0, opacity: 1 }

export const CAR_SHARING_COLOR = '#eb0000' // Mobility red, like the dock icon
const SOURCE = 'carsharing'
const DOTS = 'carsharing'
const CARS = 'carsharing-car'
const CAR_IMAGE = 'carsharing-car'
const ATTRIBUTION = '© sharedmobility.ch (SFOE)'
const BOOK = 'https://mobility.ch/en/location' // Mobility's own station finder
const RENT_FROM = 8 // on the hiking day, the car from 8:00 to 18:00 (Swiss time)
const RENT_TO = 18

export function addCarSharing(ctx: LayerContext, { hikingDay }: { hikingDay: () => string }) {
  const { map } = ctx
  map.addSource(SOURCE, { type: 'geojson', data: EMPTY, attribution: ATTRIBUTION })
  map.addImage(CAR_IMAGE, carImage(), { pixelRatio: 2 })
  map.addLayer(
    {
      id: DOTS,
      type: 'circle',
      source: SOURCE,
      minzoom: 8,
      layout: HIDDEN,
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'], 8, 2.5, 11, 8, 14, 10],
        'circle-color': CAR_SHARING_COLOR,
        'circle-stroke-color': '#ffffff',
        'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 8, 1, 11, 1.5],
      },
    },
    STAGES_BOTTOM,
  )
  map.addLayer(
    {
      id: CARS,
      type: 'symbol',
      source: SOURCE,
      minzoom: 11,
      layout: {
        ...HIDDEN,
        'icon-image': CAR_IMAGE,
        'icon-size': ['interpolate', ['linear'], ['zoom'], 11, 0.95, 14, 1.25],
        'icon-allow-overlap': true,
        'icon-ignore-placement': true,
      },
    },
    STAGES_BOTTOM,
  )
  const skip = (e: maplibregl.MapLayerMouseEvent) => !!stageAt(map, e.point)
  hoverTooltip(ctx, [DOTS], (f) => tip((f.properties as CarSharingProperties).name, 'Mobility car sharing · click to book'), {
    cursor: 'pointer',
    skip,
  })
  map.on('click', DOTS, (e) => {
    const station = e.features?.[0]?.properties as CarSharingProperties | undefined
    if (station && !ctx.planning() && !skip(e)) window.open(bookingUrl(station, hikingDay()), '_blank', 'noopener')
  })
}

/** The station on mobility.ch: "mobility:69910" -> its finder at station 69910, for the hiking day if it's one to
 *  come ('' or a past day: Mobility's own default, from now) */
export function bookingUrl({ id }: CarSharingProperties, day: string, now = new Date()): string {
  const params = new URLSearchParams({ location: `s${id.replace(/^mobility:/, '')}` })
  const start = /^\d{4}-\d{2}-\d{2}$/.test(day) ? swissTime(day, RENT_FROM) : null
  if (start && start > now) {
    params.set('start', start.toISOString())
    params.set('return', swissTime(day, RENT_TO).toISOString())
  }
  return `${BOOK}?${params}`
}

/** That hour of that day in Switzerland, summer time or not */
function swissTime(day: string, hour: number): Date {
  const noon = new Date(`${day}T12:00:00Z`)
  const zone = new Intl.DateTimeFormat('en', { timeZone: 'Europe/Zurich', timeZoneName: 'longOffset' })
    .formatToParts(noon)
    .find((p) => p.type === 'timeZoneName')!.value // "GMT+01:00"
  return new Date(`${day}T${String(hour).padStart(2, '0')}:00:00${zone.slice(3) || 'Z'}`)
}

export function setCarSharing(map: maplibregl.Map, stations: CarSharingCollection) {
  setData(map, SOURCE, stations)
}

export function showCarSharing(map: maplibregl.Map, visible: boolean) {
  show(map, DOTS, visible)
  show(map, CARS, visible)
}

/** A small white car seen from the side, 24 px for a 12 px icon */
function carImage(): ImageData {
  const size = 24
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const c = canvas.getContext('2d')!
  c.fillStyle = '#ffffff'
  c.beginPath()
  c.moveTo(3, 15)
  c.lineTo(3, 12)
  c.quadraticCurveTo(3, 10.5, 4.5, 10.2)
  c.lineTo(7, 9.6)
  c.lineTo(9.2, 6.6)
  c.quadraticCurveTo(9.8, 6, 10.8, 6)
  c.lineTo(15.2, 6)
  c.quadraticCurveTo(16.2, 6, 16.8, 6.8)
  c.lineTo(19, 9.6)
  c.lineTo(20, 9.8)
  c.quadraticCurveTo(21, 10.2, 21, 11.4)
  c.lineTo(21, 15)
  c.closePath()
  c.fill()
  // the windows cut out, then the wheels
  c.globalCompositeOperation = 'destination-out'
  c.fillRect(10.2, 7.4, 2.4, 2.2)
  c.fillRect(13.6, 7.4, 2.6, 2.2)
  c.globalCompositeOperation = 'source-over'
  for (const x of [7.5, 16.5]) {
    c.beginPath()
    c.arc(x, 15.5, 2.4, 0, Math.PI * 2)
    c.fill()
  }
  return c.getImageData(0, 0, size, size)
}
