// Car sharing (sharedmobility.ch): a red square per Mobility station, under the stages, with its name on hover;
// a click opens the station on mobility.ch, with its cars and which are free, to book (on the hiking day, if one
// is chosen).
// From zoom 8 a dot, from zoom 12 a square with a white car in it, square as the other transport's (stops.ts).

import type * as maplibregl from 'maplibre-gl'
import type { CarSharingCollection, CarSharingProperties } from '../data_providers/sharedmobility/api'
import { EMPTY, HIDDEN, hoverTooltip, setData, show, tip, type LayerContext } from './common'
import { bookingUrl } from '../xlinks/mobility'
import type { Overlay } from './overlays'
import { addLayer } from '../ui/map/layerOrder'
import { provideImage } from './lazyImages'
import { dotThenSign, ICON_RATIO, plainDotImage, SIGN_SIZE } from './signs'
import { stopImage } from './stops'

export const CAR_SHARING: Overlay = { id: 'carsharing', label: 'Car sharing', minzoom: 8, opacity: 1 }

export const CAR_SHARING_COLOR = '#eb0000' // Mobility red, like the dock icon
const SOURCE = 'carsharing'
const LAYER = 'carsharing'
const CAR_IMAGE = 'carsharing-car'
const DOT_IMAGE = 'carsharing-dot'
const ATTRIBUTION = '© sharedmobility.ch (SFOE)'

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
