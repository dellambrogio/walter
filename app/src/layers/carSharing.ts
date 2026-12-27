// Car sharing (sharedmobility.ch): a red square per Mobility station, under the stages, with its name on hover;
// a click opens the station on mobility.ch, with its cars and which are free, to book (on the hiking day, if one
// is chosen).
// From zoom 8 a dot, from zoom 12 a square with a white car in it, square as the other transport's (stops.ts).

import type * as maplibregl from 'maplibre-gl'
import type { CarSharingCollection, CarSharingProperties } from '../data_providers/sharedmobility/api'
import { EMPTY, HIDDEN, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import type { Overlay } from './overlays'
import { addLayer } from '../ui/map/layerOrder'
import { provideImage } from './lazyImages'
import { dotThenSign, ICON_RATIO, plainDotImage, SIGN_SIZE } from './signs'
import { stopImage } from './stops'

export const CAR_SHARING: Overlay = { id: 'carsharing', label: 'Car sharing', minzoom: 0, opacity: 1 }

export const CAR_SHARING_COLOR = '#eb0000' // Mobility red, like the dock icon
const SOURCE = 'carsharing'
const LAYER = 'carsharing'
const CAR_IMAGE = 'carsharing-car'
const DOT_IMAGE = 'carsharing-dot'
const ATTRIBUTION = '© sharedmobility.ch (SFOE)'
const BOOK = 'https://mobility.ch/en/location' // Mobility's own station finder
const RENT_FROM = 8 // on the hiking day, the car from 8:00 to 18:00 (Swiss time)
const RENT_TO = 18

export function addCarSharing(ctx: LayerContext, { hikingDay }: { hikingDay: () => string }) {
  const { map } = ctx
  map.addSource(SOURCE, { type: 'geojson', data: EMPTY, attribution: ATTRIBUTION })
  provideImage(map, CAR_IMAGE, carImage, { pixelRatio: ICON_RATIO })
  provideImage(map, DOT_IMAGE, () => plainDotImage(CAR_SHARING_COLOR), { pixelRatio: ICON_RATIO })
  addLayer(map, {
    id: LAYER,
    type: 'symbol',
    source: SOURCE,
    minzoom: 8,
    layout: {
      ...HIDDEN,
      'icon-image': dotThenSign(DOT_IMAGE, CAR_IMAGE),
      'icon-size': SIGN_SIZE.place,
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  })
  hoverTooltip(ctx, [LAYER], (f) => tip((f.properties as CarSharingProperties).name, 'Mobility car sharing · click to book'), {
    cursor: 'pointer',
  })
  map.on('click', LAYER, (e) => {
    const station = e.features?.[0]?.properties as CarSharingProperties | undefined
    if (station && !ctx.busy()) window.open(bookingUrl(station, hikingDay()), '_blank', 'noopener')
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
  show(map, LAYER, visible)
}

/** A white car from the front, on Mobility's red */
export const carImage = (): ImageData =>
  stopImage({
    color: CAR_SHARING_COLOR,
    glyph: {
      fill: ['M6.5 5h11l2.5 6 1.5 1.5V19H18v-2H6v2H2.5v-6.5L4 11z'],
      cut: ['M7.7 7h8.6l1.5 4H6.2z', 'M6.5 12.7a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6z', 'M17.5 12.7a1.3 1.3 0 1 1 0 2.6 1.3 1.3 0 0 1 0-2.6z'],
    },
  })
