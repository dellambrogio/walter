// What #cartography draws: for each symbol, line and area of the map, a feature or two with the properties the layers read,
// in pixels round the middle of its cell. How it looks is the layers' own (specimenMap.ts adds them as MapView does).

import { SKIES } from '../../data_providers/meteoswiss/weather'
import { LEVEL_NAMES } from '../../data_providers/slf/api'
import { CAR_SHARING } from '../../layers/carSharing'
import { PLACES } from '../../layers/places'
import { SNOW_CLASSES } from '../../layers/snow'
import { ROUTE_LINES, SNOW_LINES, WAYS } from '../../layers/sports'
import { STOP_SYMBOLS } from '../../layers/stops'
import { TRAIL_GRADES, TRAILS } from '../../layers/trailLines'
import { LEVELS, levelColor } from '../../ui/shared/levels'

type Px = [number, number]
type Shape = { type: 'Point'; at: Px } | { type: 'LineString'; at: Px[] } | { type: 'Polygon'; at: Px[] }
/** A feature for one of the map's sources */
type Feature = { source: string; shape: Shape; props?: Record<string, unknown> }
/** layers: those that draw it (their ids in layerOrder.ts); from: the zoom it's drawn from, 0 for any */
export type Sample = { name: string; about?: string; code: string; layers: string[]; from: number; features: Feature[] }
export type SampleGroup = { name: string; about: string; narrow?: boolean; samples: Sample[] }

/** A cell of the specimen map, px */
export const CELL = { w: 160, h: 64 }
/** A symbol's: the middle of the cell */
export const NARROW = 76
export const ZOOMS = [8, 11, 14]

/** The ids the stages' samples have, for the layers' filters (selectStage, filterStages) and the hover */
export const STAGE = { favourite: 'favourite', hovered: 'hovered', selected: 'selected', selectedRoute: '7' }
export const WINTER_NUMBERS = { 'winter-trail': '12', 'snowshoe-trail': '34' }

const wave = (from = -70, to = 70, y = 0): Px[] =>
  Array.from({ length: 29 }, (_, i) => {
    const x = from + ((to - from) * i) / 28
    return [x, y + 11 * Math.sin(x / 19)]
  })
const line = (source: string, props?: Feature['props'], at = wave()): Feature => ({ source, props, shape: { type: 'LineString', at } })
const point = (source: string, props?: Feature['props'], at: Px = [0, 0]): Feature => ({ source, props, shape: { type: 'Point', at } })
const area = (source: string, props?: Feature['props']): Feature => ({ source, props, shape: { type: 'Polygon', at: [[-66, -20], [-10, -26], [64, -18], [58, 22], [4, 26], [-60, 20], [-66, -20]] } })

const NUMBERS: Record<string, string> = { national: '1', regional: '38', local: '472', handicap: '905', snowshoe: 'snowshoe-trail', winter: 'winter-trail' }
const stage = (id: string, level: string, route_nr: string) => line('stages', { id, level, route_nr })
const trip = (name: string, mode: string, layers: string[]): Sample => ({
  name, code: 'layers/trip.ts', from: 0, layers: ['trip-casing', ...layers], features: [line('trip-track', { kind: 'pt', mode })],
})

export const LINE_GROUPS: SampleGroup[] = [
  {
    name: 'Routes',
    about: 'SchweizMobil’s, a colour per level, the higher the wider. The number shows from zoom 10.',
    samples: [
      ...LEVELS.map((l): Sample => ({
        name: l.label, code: 'layers/stages.ts, ui/shared/levels.ts', from: 0, features: [stage(l.id, l.id, NUMBERS[l.id])],
        layers: [...(l.dashed ? ['stages-dashed'] : ['stages-casing', 'stages']), 'route-numbers'],
      })),
      { name: 'Favourite', about: 'From afar a gold outline, from zoom 10 a star on its number (without one, the outline stays).', code: 'layers/stages.ts', from: 0, layers: ['favourite-casing', 'stages-casing', 'stages', 'favourite-numbers'], features: [stage(STAGE.favourite, 'regional', '53')] },
      { name: 'Hovered', about: 'Wider, on the map or from the list.', code: 'layers/stages.ts', from: 0, layers: ['stages'], features: [stage(STAGE.hovered, 'regional', '54')] },
      { name: 'Selected', about: 'A dark outline, on the halo of its whole route.', code: 'layers/stages.ts', from: 0, layers: ['selected-casing', 'selected'], features: [stage(STAGE.selected, 'national', STAGE.selectedRoute)] },
      { name: 'The rest of its route', about: 'The halo, round its other stages.', code: 'layers/stages.ts', from: 0, layers: ['route-halo'], features: [stage('same-route', 'national', STAGE.selectedRoute)] },
      { name: 'In your plan', about: 'The selected hike, ride or ski trail, in every tab.', code: 'layers/plannedLine.ts', from: 0, layers: ['planned-casing', 'planned'], features: [line('planned', { name: 'Planned', color: levelColor('national') })] },
      { name: 'Selected, not walked', about: 'By boat or cable car: dashed white over the line.', code: 'layers/stages.ts', from: 0, layers: ['selected-legs'], features: [stage(STAGE.selected, 'national', STAGE.selectedRoute), line('selected-legs', { mode: 'boat' }, wave(-25, 30))] },
    ],
  },
  {
    name: 'Hiking trails',
    about: 'swissTLM3D’s network by grade, in the signposts’ colours. Colours, width and outline depend on the base map: switch it above.',
    samples: TRAIL_GRADES.map((g) => ({ name: g.name, about: g.kind, code: 'layers/trailLines.ts', from: TRAILS.minzoom, layers: ['trails-casing', 'trails'], features: [line('trails', { kind: g.kind })] })),
  },
  {
    name: 'SchweizMobil’s other routes',
    about: 'Cycling, mountain bike and skating, in the colours of its own map; dashed where not paved.',
    samples: [...ROUTE_LINES.flatMap((s) => [
      { name: s.label, code: 'layers/sports.ts', from: s.minzoom, layers: [`sport-${s.id}-casing`, `sport-${s.id}`], features: [line(`sport-${s.id}`)] },
      ...(s.ways ?? []).map((w): Sample => ({ name: `${s.label}: ${WAYS[w].label.toLowerCase()}`, code: 'layers/sports.ts', from: s.minzoom, layers: [`sport-${s.id}-casing`, `sport-${s.id}-${w}`], features: [line(`sport-${s.id}`, { [w]: true })] })),
    ]),
      { name: 'Favourite ride', about: 'A gold outline around a starred cycling, mountain bike or skating route or stage.', code: 'layers/sports.ts', from: 7, layers: ['ride-favourites', 'sport-cycling-casing', 'sport-cycling'], features: [line('ride-favourites', { kind: 'cycling' }), line('sport-cycling')] },
    ],
  },
  {
    name: 'Snow trails',
    about: 'OpenStreetMap’s ski trails and sledge runs.',
    samples: [
      ...SNOW_LINES.map((s): Sample => ({ name: s.label, code: 'layers/sports.ts', from: s.minzoom, layers: [`sport-${s.id}-casing`, `sport-${s.id}`], features: [line(`sport-${s.id}`)] })),
      { name: 'Picked trail', about: 'A dark line over it.', code: 'layers/sports.ts', from: 0, layers: ['trail-picked-casing', 'trail-picked'], features: [line('trail-picked')] },
    ],
  },
  {
    name: 'Lifts',
    about: 'Black on white, as on swisstopo’s maps. The stations show from zoom 10.',
    samples: [
      { name: 'Cable car, gondola', kind: 'gondola' },
      { name: 'Chairlift', kind: 'chairlift' },
    ].map(({ name, kind }) => ({
      name, code: 'layers/lifts.ts', from: 0, layers: ['lifts-casing', 'lifts', 'lift-stations'],
      features: [line('lifts', { kind }, [[-60, 14], [60, -14]]), point('lift-stations', { kind }, [-60, 14]), point('lift-stations', { kind }, [60, -14])],
    })),
  },
  {
    name: 'My Hikes',
    about: 'The visitor’s own, magenta: apart from every level.',
    samples: [
      { name: 'Saved', code: 'layers/myHikes.ts', from: 0, layers: ['my-hikes-casing', 'my-hikes'], features: [line('my-hikes', { id: 1 })] },
      { name: 'Being drawn', code: 'layers/myHikes.ts', from: 0, layers: ['draft-casing', 'draft'], features: [line('draft')] },
      { name: 'While a point is dragged', about: 'The line it would take, and where it snaps.', code: 'layers/myHikes.ts', from: 0, layers: ['draft-preview', 'draft-snap'], features: [line('draft-preview'), point('draft-preview', {}, [0, 0])] },
      { name: 'Walk from the stop', code: 'layers/myHikes.ts', from: 0, layers: ['stop-walks'], features: [line('stop-walks', {}, [[-60, 12], [60, -12]])] },
    ],
  },
  {
    name: 'The trip there and back',
    about: 'The picked connections, all as wide: striped by what they are, dotted on foot.',
    samples: [
      trip('Train', 'rail', ['trip-bg', 'trip']),
      trip('Bus', 'bus', ['trip-bg', 'trip-bus']),
      trip('Boat', 'water', ['trip-bg', 'trip-boat']),
      { ...trip('Lift', 'gondola', ['trip-bg', 'trip-lift-cable', 'trip-lift']), about: 'With its cabins.' },
      trip('Tram', 'tram', ['trip-bg', 'trip-local']),
      trip('Funicular', 'funicular', ['trip-bg', 'trip-local']),
      trip('Any other', 'other', ['trip-other']),
      { name: 'On foot', code: 'layers/trip.ts', from: 0, layers: ['trip-walk'], features: [line('trip-track', { kind: 'walk' })] },
      { name: 'Change', code: 'layers/trip.ts', from: 0, layers: ['trip-change'], features: [line('trip-track', { kind: 'pt', mode: 'rail' }, wave(-70, 0)), line('trip-track', { kind: 'pt', mode: 'bus' }, wave(0, 70)), point('trip-track', { kind: 'change' })] },
    ],
  },
]

export const SYMBOL_GROUPS: SampleGroup[] = [
  {
    name: 'Public transport and cars',
    about: 'A white sign on a square of the kind’s colour.',
    narrow: true,
    samples: [
      ...STOP_SYMBOLS.map((s): Sample => ({ name: s.label, code: 'layers/stops.ts', from: s.major ? 10 : 12, layers: [s.major ? 'stops-major' : 'stops'], features: [point('stops', { symbol: s.id, major: s.major })] })),
      { name: CAR_SHARING.label, about: 'A dot, its car from zoom 12.', code: 'layers/carSharing.ts', from: 8, layers: ['carsharing'], features: [point('carsharing')] },
    ],
  },
  {
    name: 'Places',
    about: 'A colour per family, the pictogram for the kind; the minor ones a plain dot before zoom 12. The best webcams and viewpoints show first, the others from closer.',
    narrow: true,
    samples: [
      { name: 'Webcam, embedded', code: 'layers/webcams.ts', from: 0, layers: ['webcams'], features: [point('webcams', { level: 0, image: 'x' })] },
      { name: 'Webcam, external', code: 'layers/webcams.ts', from: 0, layers: ['webcams'], features: [point('webcams', { level: 0 })] },
      { name: 'SAC hut', code: 'layers/sacHuts.ts', from: 0, layers: ['huts'], features: [point('huts')] },
      { name: 'Cross-country centre', code: 'layers/centres.ts', from: 0, layers: ['centres'], features: [point('centres')] },
      ...PLACES.map((p): Sample => ({ name: p.label, code: 'layers/places.ts', from: p.minzoom, layers: [`place-${p.id}`], features: [point(`place-${p.id}`, { level: 0 })] })),
    ],
  },
  {
    name: 'Weather',
    about: 'The hiking day’s sky, with its highest temperature.',
    narrow: true,
    samples: SKIES.map((sky, i) => ({ name: { sun: 'Sunny', partly: 'Partly cloudy', cloud: 'Cloudy', rain: 'Rain', snow: 'Snow' }[sky], code: 'layers/weatherSymbols.ts', from: 0, layers: ['weather'], features: [point('weather', { sky, label: `${[24, 19, 12, 8, -3][i]}°`, rank: 0 }, [0, -8])] })),
  },
  {
    name: 'Wind',
    about: 'The way it blows, longer when stronger.',
    narrow: true,
    samples: [5, 15, 30, 60].map((speed) => ({ name: `${speed} km/h`, code: 'layers/wind.ts', from: 0, layers: ['wind-arrows'], features: [point('wind-arrows', { speed, from: 240, gust: speed })] })),
  },
  {
    name: 'Snow at the stations',
    about: 'The depth in a dot; the last 24 hours’ in a badge, with a +. The deeper, the darker.',
    narrow: true,
    samples: [
      ...SNOW_CLASSES.map(([cm]): Sample => ({ name: cm ? `Depth from ${cm} cm` : 'No snow', code: 'layers/snow.ts', from: 0, layers: ['snow'], features: [point('snow', { depth_cm: cm })] })),
      ...SNOW_CLASSES.map(([cm]): Sample => ({ name: cm ? `Fresh from ${cm} cm` : 'No fresh snow', code: 'layers/freshSnow.ts', from: 0, layers: ['fresh-snow'], features: [point('fresh-snow', { depth_cm: cm })] })),
    ],
  },
]

export const AREA_GROUPS: SampleGroup[] = [
  {
    name: 'Avalanches',
    about: 'The SLF’s regions by danger, with the level as a number, and the season’s accidents.',
    samples: [
      ...LEVEL_NAMES.slice(1).map((name, i): Sample => ({ name: `${i + 1} · ${name}`, code: 'layers/avalanches.ts', from: 0, layers: ['avalanches-fill', 'avalanches-line', 'avalanches-label'], features: [area('avalanches', { level: i + 1, label: `${i + 1}` })] })),
      { name: 'Accident, people caught', code: 'layers/avalanches.ts', from: 0, layers: ['avalanches-accidents'], features: [point('avalanches-accidents', { dead: 0, text: '2 caught' })] },
      { name: 'Accident, someone died', code: 'layers/avalanches.ts', from: 0, layers: ['avalanches-accidents'], features: [point('avalanches-accidents', { dead: 1, text: '1 dead' })] },
    ],
  },
]

export const SAMPLE_GROUPS = [...LINE_GROUPS, ...SYMBOL_GROUPS, ...AREA_GROUPS]
export const SAMPLES = SAMPLE_GROUPS.flatMap((g) => g.samples)
