// What each layer shows, in a line under its name in Layers (ui/mobile/LayersSheet.tsx). A new layer needs its text here, or the build fails.

import type { ACTION_CAPABILITIES, Capability } from '../activities/activities'

export type LayerText = { about: string }

type Layer = Exclude<Capability, (typeof ACTION_CAPABILITIES)[number]>

export const LAYER_TEXT: Record<Layer, LayerText> = {
  national: { about: 'The long hiking routes across the country' },
  regional: { about: 'Hiking routes through a region' },
  local: { about: 'Short hiking routes, most of them a day or less' },
  handicap: { about: 'Barrier-free routes' },
  snowshoe: { about: 'Signposted snowshoe trails' },
  winter: { about: 'Winter hiking trails on prepared snow' },
  trails: { about: 'Every hiking, mountain and alpine trail' },
  closures: { about: 'Closed hiking trails and the ways around them' },
  snowshoeroutes: { about: 'Snowshoe tours in the mountains, not signposted, from swisstopo and the Swiss Alpine Club' },
  skiroutes: { about: 'Ski tours in the mountains, not ski slopes, from swisstopo and the Swiss Alpine Club' },
  steep: { about: 'Steep ground, where avalanches can start' },
  wildlife: { about: 'Rest zones for wild animals, and the paths allowed' },
  dogs: { about: 'Alps where dogs guard the herds' },
  parks: { about: 'The National Park, regional nature parks and nature discovery parks' },
  forest: { about: 'Where the woods are' },
  trees: { about: 'Broadleaf or conifer forest' },
  vegetation: { about: 'How tall the trees and bushes are' },
  cycling: { about: 'Signposted cycling routes' },
  mtb: { about: 'Signposted mountain bike routes' },
  skating: { about: 'Signposted routes for inline skates' },
  rideclosures: { about: 'Closed cycling and mountain bike routes and the ways around them' },
  xcski: { about: 'Cross-country ski trails' },
  sledging: { about: 'Runs for a sledge' },
  weather: { about: 'The day’s weather and highest temperature, place by place' },
  sunlight: { about: 'Where the sun shines, between the clouds and above the fog' },
  clouds: { about: 'Clouds, rain, snow and thunderstorms, hour by hour' },
  fog: { about: 'The sea of fog and how high its top is' },
  snow: { about: 'How deep the snow is' },
  wind: { about: 'Wind direction and gusts, in km/h' },
  freshsnow: { about: 'The snow that fell in the last 24 hours' },
  avalanches: { about: 'Today’s avalanche danger, region by region, and the season’s accidents' },
  stops: { about: 'Stops of trains, buses, trams, boats and lifts' },
  lifts: { about: 'Cable cars, gondolas, chairlifts and funiculars' },
  carsharing: { about: 'Mobility’s stations' },
  webcams: { about: 'Live pictures from the mountains' },
  huts: { about: 'Huts of the Swiss Alpine Club' },
  mountainhuts: { about: 'Huts other than the SAC’s, to sleep or eat at' },
  water: { about: 'Fountains and springs to fill a bottle' },
  viewpoints: { about: 'Places with a view' },
  picnic: { about: 'Picnic tables and places to grill' },
  shelters: { about: 'A roof when it rains' },
  restaurants: { about: 'Places to eat away from the towns and villages' },
  hotels: { about: 'Hotels to stay the night' },
  guesthouses: { about: 'Guest houses and bed and breakfasts' },
  camping: { about: 'Campsites' },
  bikerental: { about: 'Shops that rent bikes' },
  skirental: { about: 'Shops that rent skis' },
  centres: { about: 'Cross-country skiing centres and their trails' },
  swimming: { about: 'Places to swim' },
  sights: { about: 'Castles, waterfalls and other sights' },
  toilets: { about: 'Public toilets' },
  'my-hikes': { about: 'The hikes you drew or imported' },
}

export const CANTONS_TEXT: LayerText = { about: 'Where one canton ends and the next begins' }
export const BUILDINGS_TEXT: LayerText = { about: 'Houses standing up, best with 3D mountains on' }
