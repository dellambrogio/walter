// The order of the map's layers, bottom to top: the one place that decides what is drawn over what. MapLibre has no
// z-index: a layer's place is set when it's added, before another layer. Every layer of ours is added with
// addLayer() below, which puts it under the next layer of this list already on the map, so the order holds
// whatever order the layers are added in. Move a line here to move a layer on the map. The rules for what goes
// over what are the cartography skill's (.claude/skills/cartography/z-index.md).

import type * as maplibregl from 'maplibre-gl'
import { isTownNames } from '../../basemap/names'

/** Stands for the base map's minor names (hamlets, peaks, roads, points: its symbol layers, in its own order) */
export const LABELS = 'base-map-labels'
/** Stands for the base map's names of towns and villages (basemap/names.ts), which MapView puts over its other layers */
export const TOWN_NAMES = 'base-map-town-names'

export const LAYER_ORDER = [
  // (under everything: the vector base maps' fills and lines, light then winter, each in its own order)
  // Raster base maps (one shown at a time; they hide the vector base map)
  'base-color',
  'base-color-winter',
  'base-aerial',
  // geo.admin.ch overlays
  // The forest, its tree types and the vegetation's height (layers/trails.ts): washes under the light and the shadows
  'overlay-forest',
  'overlay-trees',
  'overlay-vegetation',
  // The relief shaded from the sun at the time picked under Time in the dock (layers/sunLight.ts)
  'sun-shade',
  // and the mountains' cast shadows (layers/shadow)
  'sun-cast',
  // and the sunshine where the forecast has sun (layers/sunSpots.ts): light, so with the shading, under the washes
  'sun-spots',
  // The avalanche bulletin's regions (SLF), coloured by the danger level
  'avalanches-fill',
  'avalanches-line',
  // The model's snow depth (MeteoSwiss), a wash under the fog
  'snow-raster',
  // The forecast's gusts (MeteoSwiss), a wash in bands
  'wind-raster',
  // The sea of fog and the overcast cloud cover (MeteoSwiss): over the map, under the trails and the hikes
  'overlay-fog',
  'fog-sea-3d',
  'fog-deck-3d',
  // and its mean wind's arrows, over the fog, under the trails
  'wind-arrows',
  // The animated rain, snow, clouds and storms (MeteoSwiss; a WebGL layer of ours), under the trails
  'clouds',
  // Areas over the land (geo.admin.ch): steep slopes, wildlife areas, guardian dogs' alps, parks
  'overlay-steep',
  'overlay-wildlife',
  'overlay-dogs',
  'overlay-parks',
  // The canton borders (swissBOUNDARIES3D): over the washes and the areas, under the routes
  'overlay-cantons',
  // The base map's buildings raised in 3D (layers/buildings.ts): the reference map, so under the routes and points,
  // which are drawn over them (an exception to 3D over 2D: they're the background, the routes the figure)
  'buildings-3d',
  // Lines, from the general network to what the user picked. The hiking trails, then their closures
  'trails-casing',
  'trails',
  'overlay-closures',
  // The other sports' routes: SchweizMobil's cycling, mountain bike and skating, then the ski trails and sledge runs (OpenStreetMap)
  'ride-favourites', // the starred ones' gold outline, under all their casings: they share roads
  'sport-cycling-casing',
  'sport-cycling',
  'sport-cycling-unpaved',
  'sport-cycling-transport',
  'sport-mtb-casing',
  'sport-mtb',
  'sport-mtb-unpaved',
  'sport-mtb-singletrail',
  'sport-mtb-transport',
  'sport-skating-casing',
  'sport-skating',
  'sport-skating-unpaved',
  'overlay-rideclosures', // their closures and detours, over them: what's in force goes over the line it's on
  'sport-xcski-casing',
  'sport-xcski',
  'sport-sledging-casing',
  'sport-sledging',
  'sport-cycling-hit',
  'sport-mtb-hit',
  'sport-skating-hit',
  'sport-xcski-hit', // their wider invisible lines, what the pointer hits (layers/sports.ts)
  'sport-sledging-hit',
  'trail-picked-casing', // the picked trail (layers/sports.ts)
  'trail-picked',
  // Lifts
  'lifts-casing',
  'lifts',
  'lifts-hit',
  'lifts-3d',
  // SchweizMobil stages: the whole route's halo, the favourites' gold outline, the lines, the selected one, the hit target
  'route-halo',
  'favourite-casing',
  'stages-casing',
  'stages',
  'stages-dashed',
  'selected-casing',
  'selected',
  'selected-legs', // its legs not walked (boat, cable car...), dashed white over it
  // With Vegetation height on, the stages and My Hikes drawn again, dashed under the trees (layers/canopy.ts)
  'canopy',
  'stages-hit',
  // My Hikes: the user's own, above the published stages (and its hike wins a click there: layers/stages.ts)
  'my-hikes-casing',
  'my-hikes',
  'my-hikes-hit',
  // The picked public transport trip: what the user is acting on, over the other lines
  'trip-casing',
  'trip-bg',
  'trip',
  'trip-boat',
  'trip-other',
  'trip-local',
  'trip-bus',
  'trip-lift-cable',
  'trip-lift',
  'trip-walk',
  // The base map's minor names (hamlets, peaks, roads, its own points): over the background and the routes, under our
  // points, which they give way to
  LABELS,
  // Points, over every line, the less important first: where two signs would touch, the one further down this list stays and
  // the other waits for a closer zoom (layers/declutter.ts). The lift stations and FOT's stops (map tiles), then services and
  // places to eat and sleep
  'lift-stations',
  'overlay-stops',
  'carsharing',
  'place-toilets',
  'place-bikerental',
  'place-skirental',
  'place-guesthouses',
  'place-hotels',
  'place-camping',
  'place-restaurants',
  // What a day outdoors stops at
  'place-picnic',
  'place-shelters',
  'place-water',
  'place-swimming',
  'place-sights',
  'centres',
  // The bus and tram stops, the webcams and viewpoints, the stations, lifts and piers, then the huts
  'stops',
  'webcams',
  'place-viewpoints',
  'stops-major',
  'huts',
  'place-mountainhuts',
  // The webcam, place or centre open in its panel: always there (layers/openSign.ts)
  'open-sign',
  // This season's avalanche accidents (SLF), with the avalanche regions: few, so over the other places
  'avalanches-accidents',
  // The picked trip's changes, over the other points
  'trip-change',
  // The avalanche regions' danger levels as numbers: text, over the lines and points, under the route numbers
  'avalanches-label',
  // The route numbers on the stages, in a box of their level's colour: text, over the lines and points
  'route-numbers',
  'favourite-numbers',
  // The names of towns and villages: over the points too, so the place itself always reads; only the active subject goes
  // over them
  TOWN_NAMES,
  // The hike being drawn and the walks from the stops to its ends
  'stop-walks',
  'draft-casing',
  'draft',
  'draft-preview', // while a point is dragged: the line routed through where it is, and where it snaps
  'draft-snap',
  // Weather symbols
  'weather',
  // Snow depth at the stations: over the weather symbols, which give way to them (layers/snow.ts)
  'snow',
  // and the fresh snow's badges, above its dots (layers/freshSnow.ts)
  'fresh-snow',
  // The animated vehicles, hikers and skiers on every selected route (animations/vehicleAnimator.ts): what moves and stands up
  // from the map, over every flat symbol
  'trip-vehicles-dots',
  'trip-vehicles',
  'trip-vehicles-upright',
  'vehicles-3d',
  // Over everything, drawn as WebGL2 sprites and triangles inside MapLibre: wildlife, guardian dogs, hikers, birds
  'map-sprites',
] as const

const ours = new Set<string>(LAYER_ORDER)

/** The layer a layer goes under: the next of LAYER_ORDER on the map (the base map's first such label for LABELS and TOWN_NAMES), or
 *  undefined for the top. */
export function beforeId(map: maplibregl.Map, id: string): string | undefined {
  const at = LAYER_ORDER.indexOf(id as (typeof LAYER_ORDER)[number])
  if (at < 0 || id === LABELS || id === TOWN_NAMES) throw new Error(`Layer ${id} is not in LAYER_ORDER (ui/map/layerOrder.ts)`)
  for (const next of LAYER_ORDER.slice(at + 1)) {
    if (next === LABELS || next === TOWN_NAMES) {
      // getLayersOrder(), not getStyle(), which copies the whole style (every base map's layers)
      const label = map.getLayersOrder().find((l) => !ours.has(l) && isTownNames(l) === (next === TOWN_NAMES) && map.getLayer(l)?.type === 'symbol')
      if (label) return label
    } else if (map.getLayer(next)) return next
  }
  return undefined
}

/**
 * Turns off MapLibre's checks of each source and layer added, until the function it gives is called. For each one it
 * copies the whole style, every base map's layers: together a quarter of a second of the start (1 s on a phone). In
 * development they stay, to catch mistakes in ours. (`_validate` is MapLibre's own: were it gone, the checks stay.)
 */
export function skipChecks(map: maplibregl.Map): () => void {
  if (import.meta.env.DEV) return () => {}
  const style = map.style as unknown as { _validate?: () => boolean }
  style._validate = () => false // "nothing wrong"
  return () => void delete style._validate // the class's own again
}

/** Adds one of our layers at its place in LAYER_ORDER */
export function addLayer(map: maplibregl.Map, layer: maplibregl.AddLayerObject) {
  map.addLayer(layer, beforeId(map, layer.id))
}
