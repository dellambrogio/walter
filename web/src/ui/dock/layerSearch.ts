// The Layers drawer's search: every layer's text beside its name (what it shows, the legend's words, where it comes
// from), and what a query finds in it. A new layer needs its text here, or the build fails.

import { BASE_MAPS } from '../../basemap/basemaps'
import type { ACTION_CAPABILITIES, Capability } from '../activities/activities'

/** about: a line shown under the layer's name while searching; words: the rest that finds it (its legend, its source) */
export type LayerText = { about: string; words: string }

type Layer = Exclude<Capability, (typeof ACTION_CAPABILITIES)[number]>
const SCHWEIZMOBIL = 'SchweizMobil Switzerland Mobility FEDRO route stage'
const OSM = 'OpenStreetMap OSM'
const ICON = 'MeteoSwiss ICON forecast'

export const LAYER_TEXT: Record<Layer, LayerText> = {
  national: { about: 'The long hiking routes across the country', words: `${SCHWEIZMOBIL} Via Alpina` },
  regional: { about: 'Hiking routes through a region', words: SCHWEIZMOBIL },
  local: { about: 'Short hiking routes, most of them a day or less', words: SCHWEIZMOBIL },
  handicap: { about: 'Barrier-free routes', words: `${SCHWEIZMOBIL} wheelchair pushchair pram disabled handicap obstacle-free` },
  snowshoe: { about: 'Signposted snowshoe trails', words: `${SCHWEIZMOBIL} snowshoeing winter snow` },
  winter: { about: 'Winter hiking trails on prepared snow', words: `${SCHWEIZMOBIL} walking snow` },
  trails: { about: 'Every hiking, mountain and alpine trail', words: 'path footpath yellow red blue white signpost T1 T2 T3 T4 swisstopo' },
  closures: { about: 'Closed hiking trails and the ways around them', words: 'closed blocked detour diversion warning FEDRO geo.admin.ch' },
  steep: { about: 'Steep ground, where avalanches can start', words: 'slope gradient incline steepness 30 35 40 45 degrees swisstopo' },
  wildlife: { about: 'Rest zones for wild animals, and the paths allowed', words: 'animals deer ibex chamois reserve protected binding recommended restrictions FOEN' },
  dogs: { about: 'Alps where dogs guard the herds', words: 'sheep livestock herd pasture protection FOEN' },
  parks: { about: 'The National Park, regional nature parks and nature discovery parks', words: 'nature protected reserve core buffer transition zone FOEN' },
  forest: { about: 'Where the woods are', words: 'woodland trees shade swisstopo' },
  trees: { about: 'Broadleaf or conifer forest', words: 'deciduous coniferous needle leaf mixed woodland larch autumn colours forest inventory WSL FOEN' },
  vegetation: { about: 'How tall the trees and bushes are', words: 'canopy forest shade height metres forest inventory WSL FOEN' },
  cycling: { about: 'Signposted cycling routes', words: `${SCHWEIZMOBIL} Veloland bike bicycle velo` },
  mtb: { about: 'Signposted mountain bike routes', words: `${SCHWEIZMOBIL} MTB bicycle trail` },
  skating: { about: 'Signposted routes for inline skates', words: `${SCHWEIZMOBIL} skates rollerblade` },
  rideclosures: { about: 'Closed cycling, mountain bike and skating routes and the ways around them', words: `${SCHWEIZMOBIL} closed blocked detour diversion warning roadworks pass winter FEDRO geo.admin.ch` },
  xcski: { about: 'Cross-country ski trails', words: `${OSM} skiing nordic langlauf loipe classic skating track snow` },
  sledging: { about: 'Runs for a sledge', words: `${OSM} sled toboggan snow winter` },
  weather: { about: 'The day’s weather and highest temperature, place by place', words: 'MeteoSwiss forecast sunny partly cloudy rain snow degrees °C warm cold' },
  sunlight: { about: 'Where the sun shines, between the clouds and above the fog', words: `${ICON} sunny sunshine bright` },
  clouds: { about: 'Clouds, rain, snow and thunderstorms, hour by hour', words: `${ICON} overcast showers precipitation snowfall storm lightning` },
  fog: { about: 'The sea of fog and how high its top is', words: `${ICON} mist low cloud overcast inversion above` },
  snow: { about: 'How deep the snow is', words: `${ICON} SLF stations measured cm winter` },
  wind: { about: 'Wind direction and gusts, in km/h', words: `${ICON} windy storm foehn arrows` },
  freshsnow: { about: 'The snow that fell in the last 24 hours', words: 'MeteoSwiss SLF stations measured new snow powder snowfall cm winter' },
  avalanches: { about: 'Today’s avalanche danger, region by region, and the season’s accidents', words: 'SLF bulletin risk level low moderate considerable high very high snow' },
  stops: { about: 'Stops of trains, buses, trams, boats and lifts', words: 'station railway metro ship timetable SBB PostBus FOT BAV' },
  lifts: { about: 'Cable cars, gondolas, chairlifts and funiculars', words: 'ropeway aerial tramway station swisstopo' },
  carsharing: { about: 'Mobility’s stations', words: 'rent hire vehicle sharedmobility.ch' },
  webcams: { about: 'Live pictures from the mountains', words: 'camera panorama view Roundshot foto-webcam MeteoSwiss' },
  huts: { about: 'Huts of the Swiss Alpine Club', words: `${OSM} CAS overnight sleep stay food` },
  mountainhuts: { about: 'Huts other than the SAC’s, to sleep or eat at', words: `${OSM} cabin refuge overnight stay` },
  water: { about: 'Fountains and springs to fill a bottle', words: `${OSM} tap` },
  viewpoints: { about: 'Places with a view', words: `${OSM} panorama lookout scenic` },
  picnic: { about: 'Picnic tables and places to grill', words: `${OSM} fireplace barbecue BBQ lunch` },
  shelters: { about: 'A roof when it rains', words: `${OSM} refuge` },
  restaurants: { about: 'Places to eat away from the towns and villages', words: 'swisstopo OpenStreetMap OSM food eat lunch inn Bergrestaurant Berggasthaus Beizli buvette' },
  hotels: { about: 'Hotels to stay the night', words: `${OSM} accommodation overnight sleep room` },
  guesthouses: { about: 'Guest houses and bed and breakfasts', words: `${OSM} BnB accommodation overnight sleep room` },
  camping: { about: 'Campsites', words: `${OSM} tent caravan overnight sleep` },
  bikerental: { about: 'Shops that rent bikes', words: `${OSM} hire bicycle velo e-bike` },
  skirental: { about: 'Shops that rent skis', words: `${OSM} hire equipment sport` },
  centres: { about: 'Cross-country skiing centres and their trails', words: 'nordic langlauf Switzerland Tourism' },
  swimming: { about: 'Places to swim', words: `${OSM} lake river beach pool bathing` },
  sights: { about: 'Castles, waterfalls and other sights', words: `${OSM} attraction monument museum tourism` },
  toilets: { about: 'Public toilets', words: `${OSM} WC restroom loo` },
  'my-hikes': { about: 'The hikes you drew or imported', words: 'mine own saved drawn GPX' },
}

/** The base maps' (basemap/basemaps.ts) and what's beside them in every activity */
export const BASE_TEXT: Record<string, LayerText> = {
  light: { about: 'A plain, pale map', words: 'swisstopo base map' },
  color: { about: 'The national map, in colour', words: 'swisstopo base map topographic contour lines' },
  winter: { about: 'A plain map in winter colours', words: 'swisstopo base map snow' },
  'color-winter': { about: 'The national map, in winter colours', words: 'swisstopo base map topographic contour lines snow' },
  aerial: { about: 'Photos from the air', words: 'swisstopo base map swissimage aerial satellite orthophoto' },
}
export const SHADOW_TEXT: LayerText = { about: 'What the mountains shade, at the hour picked', words: 'sun shade light' }
export const CANTONS_TEXT: LayerText = { about: 'Where one canton ends and the next begins', words: 'boundaries cantonal swisstopo' }
export const BUILDINGS_TEXT: LayerText = { about: 'Houses standing up, best with 3D mountains on', words: 'swisstopo' }

const words = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean)
/** A plural finds the singular too: "huts" the hut */
const stem = (w: string) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w)

/** Whether a query finds a text: each of its words starts one of the text's, in any order, accents and capitals
 *  aside ("rain" finds rain, not terrain). An empty query finds everything. */
export function found(query: string, ...texts: string[]): boolean {
  const all = texts.flatMap(words)
  return words(query).every((q) => all.some((w) => w.startsWith(stem(q))))
}

/** Whether something was typed that can be searched */
export const searching = (query: string) => words(query).length > 0

/** The base maps a query finds */
export const basesFound = (query: string, section: string) =>
  BASE_MAPS.filter((b) => found(query, section, b.label, BASE_TEXT[b.id].about, BASE_TEXT[b.id].words))
