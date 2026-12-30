import type { ExpressionSpecification } from 'maplibre-gl'
import type { Grade, Level, StageSummary } from '../../data_providers/swissmobility/api'
import type { Weather } from '../../data_providers/meteoswiss/api'
import { DEFAULT_LEVELS } from '../shared/levels'
import { CONDITIONS, meets, type Condition } from '../../data_providers/meteoswiss/weather'

export type Range = [number, number]
export type Filters = {
  text: string // words to find in the route name or a stage's start or end
  levels: Level[]
  km: Range
  time: Range
  ascent: Range
  station: Range
  snow: Range // the snow depth on `wxDay` (the Snow layer's model)
  fitness: Grade[]
  technique: Grade[]
  wxDay: string // forecast date (YYYY-MM-DD) the weather is shown and filtered for; '' = none
  weather: Condition[] // must all hold on `day`
  fog: boolean // only stages that reach above the sea of fog on `day` (or have none)
  favourites: boolean // only the stages starred in this browser
  hideDone: boolean // not the stages and My Hikes marked as done in this browser
  canton: string // only the stages starting in it (its abbreviation); '' = all.
}

/** A short path between two trails, listed by SchweizMobil as a route: no day out, so last in the list by length, time… */
export const isConnector = (s: Pick<StageSummary, 'from_name'>) => /^(Verbindungsweg|Accès )/.test(s.from_name)

export const GRADES: Grade[] = ['easy', 'medium', 'difficult']

// Slider bounds (data: 2-35 km, 0.5-10.75 h, 0-2,300 m, 2-240 km from the start station). The top of a range means "and more".
export const BOUNDS = {
  km: { min: 0, max: 35, step: 1 },
  time: { min: 0, max: 11, step: 0.5 },
  ascent: { min: 0, max: 2300, step: 50 },
  station: { min: 0, max: 150, step: 5 },
  snow: { min: 0, max: 150, step: 10 }, // cm, the model's on the hiking day
} as const
export type RangeKey = keyof typeof BOUNDS

export const DEFAULT_FILTERS: Filters = {
  text: '',
  levels: DEFAULT_LEVELS,
  km: [BOUNDS.km.min, BOUNDS.km.max],
  time: [BOUNDS.time.min, BOUNDS.time.max],
  ascent: [BOUNDS.ascent.min, BOUNDS.ascent.max],
  station: [BOUNDS.station.min, BOUNDS.station.max],
  snow: [BOUNDS.snow.min, BOUNDS.snow.max],
  fitness: GRADES,
  technique: GRADES,
  wxDay: '',
  weather: [],
  fog: false,
  favourites: false,
  hideDone: false,
  canton: '',
}

/** What the map's layers know about a stage on the hiking day; each only while its layer is on and has the day */
export type LayerTests = {
  fog?: (s: StageSummary) => boolean // out of the fog
  snow?: (s: StageSummary) => number | null // the snow depth, cm
}

const FIELD = { km: 'km', time: 'time_h', ascent: 'ascent', station: 'station_km' } as const
const STAGE_RANGES = Object.keys(FIELD) as (keyof typeof FIELD)[] // the stage's own values (snow is the layer's)
// In the vector tiles; the others depend on the start station, so the map filters those by stage id
const TILE_RANGES = ['km', 'time', 'ascent'] as const
const USER_RANGES = ['station'] as const

export const isOpen = (key: RangeKey, [lo, hi]: Range) => lo <= BOUNDS[key].min && hi >= BOUNDS[key].max

/** A range at its slider bounds doesn't filter, so values beyond the bounds (or missing) still match. */
function inRange(key: RangeKey, range: Range, value: number | null): boolean {
  if (isOpen(key, range)) return true
  if (value === null) return false
  const [lo, hi] = range
  return (lo <= BOUNDS[key].min || value >= lo) && (hi >= BOUNDS[key].max || value <= hi)
}

// Lower case without accents, so "zurich" finds Zürich
const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
const words = (s: string) => fold(s).split(/[^\p{L}\p{N}]+/u).filter(Boolean)

/** Every word typed starts a word of the route name or a stage end ("grindel" finds Grindelwald), or is the route number. */
export function matchesText(text: string, s: Pick<StageSummary, 'route_name' | 'from_name' | 'to_name' | 'route_nr'>): boolean {
  const query = words(text)
  if (!query.length) return true
  const names = words(`${s.route_name} ${s.from_name} ${s.to_name}`)
  return query.every((q) => q === s.route_nr || names.some((w) => w.startsWith(q)))
}

/** Every word typed starts a word of the name ("burg" finds Burglauenen); anything without words */
export function matchesName(text: string, name: string): boolean {
  const names = words(name)
  return words(text).every((q) => names.some((w) => w.startsWith(q)))
}

/** One of My Hikes in the results: found by its name, and within distance, time and ascent (the rest is the stages');
 *  none while only favourites are shown (only stages have a star) */
export function matchesMyHike(f: Filters, h: { name: string; km: number; time_h: number; ascent: number; done?: boolean }): boolean {
  return !f.favourites && !(f.hideDone && h.done) && matchesName(f.text, h.name) && inRange('km', f.km, h.km) && inRange('time', f.time, h.time_h) && inRange('ascent', f.ascent, h.ascent)
}

/** Weather conditions only filter once a forecast day is picked (and the forecast has loaded). */
function matchesWeather(f: Filters, s: StageSummary, weather: Weather | null): boolean {
  return !f.weather.length || !weather?.dates.includes(f.wxDay) || meets(f.weather, weather, s.id, f.wxDay)
}

const NONE: ReadonlySet<string> = new Set()

/** Which layers' filters can filter now: their layer on, and it has the hiking day (else the filter is hidden or greyed out) */
export type Usable = { weather: boolean; fog: boolean; snow: boolean }

/** The filters as the query uses them: one that can't filter now (hidden or greyed out) left out, so it never
 *  narrows the list or the map; it keeps its value for when it can again */
export function usableFilters(f: Filters, usable: Usable): Filters {
  return {
    ...f,
    weather: usable.weather ? f.weather : DEFAULT_FILTERS.weather,
    fog: usable.fog && f.fog,
    snow: usable.snow ? f.snow : DEFAULT_FILTERS.snow,
  }
}

const matchesFog = (f: Filters, s: StageSummary, { fog }: LayerTests) => !f.fog || !fog || fog(s)
const matchesSnow = (f: Filters, s: StageSummary, { snow }: LayerTests) => isOpen('snow', f.snow) || !snow || inRange('snow', f.snow, snow(s))
const matchesLayers = (f: Filters, s: StageSummary, tests: LayerTests) => matchesFog(f, s, tests) && matchesSnow(f, s, tests)
const layerFilters = (f: Filters, { fog, snow }: LayerTests) => (f.fog && !!fog) || (!isOpen('snow', f.snow) && !!snow)

export function matches(f: Filters, s: StageSummary, weather: Weather | null, favourites: ReadonlySet<string> = NONE, tests: LayerTests = {}, done: ReadonlySet<string> = NONE): boolean {
  return (
    (!f.favourites || favourites.has(s.id)) &&
    (!f.hideDone || !done.has(s.id)) &&
    (!f.canton || s.canton === f.canton) &&
    matchesText(f.text, s) &&
    matchesWeather(f, s, weather) &&
    matchesLayers(f, s, tests) &&
    f.levels.includes(s.level) &&
    f.fitness.includes(s.fitness) &&
    f.technique.includes(s.technique) &&
    STAGE_RANGES.every((k) => inRange(k, f[k], s[FIELD[k]]))
  )
}

/**
 * The same test as `matches`, as a MapLibre filter on the stage tiles. The tiles have no per-user values
 * (station distance, travel times, weather) and folding accents is beyond MapLibre expressions, so those
 * (and the text search) become a list of matching stage ids; so do the favourites and the stages done.
 */
export function toExpression(f: Filters, stages: StageSummary[] | null, weather: Weather | null, favourites: ReadonlySet<string> = NONE, tests: LayerTests = {}, done: ReadonlySet<string> = NONE): ExpressionSpecification {
  const all: ExpressionSpecification[] = [
    ['in', ['get', 'level'], ['literal', f.levels]],
    ['in', ['get', 'fitness'], ['literal', f.fitness]],
    ['in', ['get', 'technique'], ['literal', f.technique]],
  ]
  if (f.favourites) all.push(['in', ['get', 'id'], ['literal', [...favourites]]])
  if (f.hideDone && done.size) all.push(['!', ['in', ['get', 'id'], ['literal', [...done]]]])
  const userRanges = USER_RANGES.filter((k) => !isOpen(k, f[k]))
  if ((userRanges.length || f.text.trim() || f.canton || f.weather.length || layerFilters(f, tests)) && stages) {
    const ids = stages
      .filter(
        (s) =>
          matchesText(f.text, s) &&
          (!f.canton || s.canton === f.canton) &&
          matchesWeather(f, s, weather) &&
          matchesLayers(f, s, tests) &&
          userRanges.every((k) => inRange(k, f[k], s[FIELD[k]])),
      )
      .map((s) => s.id)
    all.push(['in', ['get', 'id'], ['literal', ids]])
  }
  for (const k of TILE_RANGES) {
    const [lo, hi] = f[k]
    if (lo > BOUNDS[k].min) all.push(['>=', ['get', FIELD[k]], lo])
    if (hi < BOUNDS[k].max) all.push(['<=', ['get', FIELD[k]], hi])
  }
  return ['all', ...all]
}

export const isDefault = (f: Filters) => JSON.stringify(f) === JSON.stringify(DEFAULT_FILTERS)

// URL hash params: only what differs from the defaults, e.g. q=grindelwald&km=5-15&fit=easy,medium. The link's other
// keys (deeplink.ts: stage, route, map, base, ov, 3d, activity, hike, name) are taken: a filter named as one of them
// would be overwritten
const PARAM = { text: 'q', wxDay: 'wxd', weather: 'wx', fog: 'fog', favourites: 'fav', hideDone: 'nodone', canton: 'canton', levels: 'lvl', km: 'km', time: 'h', ascent: 'up', station: 'st', snow: 'snow', fitness: 'fit', technique: 'tech' } as const

export function writeParams(f: Filters, params: URLSearchParams): void {
  for (const key of Object.keys(PARAM) as (keyof Filters)[]) {
    const value = f[key]
    if (JSON.stringify(value) === JSON.stringify(DEFAULT_FILTERS[key])) continue
    params.set(
      PARAM[key],
      typeof value === 'boolean' ? '1' : typeof value === 'string' ? value : key in BOUNDS ? (value as Range).join('-') : (value as string[]).join(','),
    )
  }
}

export function readParams(params: URLSearchParams): Filters {
  const f = structuredClone(DEFAULT_FILTERS)
  f.text = params.get(PARAM.text) ?? ''
  f.wxDay = params.get(PARAM.wxDay) ?? '' // a past date just matches no forecast day
  f.canton = /^[A-Z]{2}$/.exec(params.get(PARAM.canton) ?? '')?.[0] ?? ''
  f.favourites = params.get(PARAM.favourites) === '1' // the favourites of whoever opens the link
  f.hideDone = params.get(PARAM.hideDone) === '1' // and what they've done
  f.fog = params.get(PARAM.fog) === '1'
  for (const k of Object.keys(BOUNDS) as RangeKey[]) {
    const [lo, hi] = (params.get(PARAM[k]) ?? '').split('-').map(Number)
    if (Number.isFinite(lo) && Number.isFinite(hi) && lo <= hi) f[k] = [lo, hi]
  }
  const list = <T extends string>(name: string, allowed: readonly T[]): T[] | null => {
    const raw = params.get(name)
    return raw === null ? null : (raw.split(',').filter((v) => (allowed as readonly string[]).includes(v)) as T[])
  }
  f.levels = list(PARAM.levels, ['national', 'regional', 'local', 'handicap', 'snowshoe', 'winter'] as const) ?? f.levels
  f.fitness = list(PARAM.fitness, GRADES) ?? f.fitness
  f.technique = list(PARAM.technique, GRADES) ?? f.technique
  f.weather = list(PARAM.weather, CONDITIONS.map((c) => c.id)) ?? f.weather
  return f
}

/** The text of a range in use, or null at its bounds (not filtering). */
export function rangeText({ min, max }: { min: number; max: number }, [lo, hi]: Range, format: (v: number) => string): string | null {
  if (lo <= min && hi >= max) return null
  if (hi >= max) return `≥ ${format(lo)}`
  if (lo <= min) return `≤ ${format(hi)}`
  return lo === hi ? format(lo) : `${format(lo)}–${format(hi)}`
}
