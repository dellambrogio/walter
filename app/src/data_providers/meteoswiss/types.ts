// What comes out of the MeteoSwiss local forecast (open data, "Source: MeteoSwiss"), read by the browser
// straight from MeteoSwiss's files (source.ts)

import type { XY } from '../swisstopo/types'

/** One day's forecast; any value null where MeteoSwiss has none */
export type DayWeather = {
  /** MeteoSwiss's daily weather pictogram number (daytime), e.g. 1 sunny, 4 overcast; we draw our own icons */
  symbol: number | null
  /** Rain and snow in the hiking hours (hours.ts's HIKING), mm; over the whole day where the forecast has no hours */
  precip_mm: number | null
  /** The highest chance of rain or snow in the hiking hours, %; null where the forecast has no hours */
  chance: number | null
  /** Sunshine in the hiking hours, minutes; null where the forecast has no hours */
  sun_min: number | null
  /** °C, at the hike's highest point (coldest night up there) */
  tmin: number | null
  /** °C, at its lowest point (warmest it gets on the way) */
  tmax: number | null
}

/** The forecast for one stage or hike, from its nearest forecast point */
export type StageWeather = {
  /** Its forecast point: "kind/id" (MeteoSwiss's point type and id), what its hours are found by */
  point_key: string
  /** Forecast point name and height */
  point: string
  point_m: number
  /** The hike's highest and lowest point, metres: what the temperatures are shifted to */
  top_m: number
  low_m: number
  /** One entry per date of the forecast (see `dates`); null for a missing day */
  days: (DayWeather | null)[]
}

/** The forecast for every stage */
export type Weather = {
  /** When MeteoSwiss computed it, ISO timestamp */
  run: string
  /** "YYYY-MM-DD", local days, today first (9 days) */
  dates: string[]
  /** By stage id */
  stages: Record<string, StageWeather>
}

/** The same for one line, e.g. one of My Hikes */
export type LineWeather = { run: string; dates: string[]; weather: StageWeather }

/** A forecast point for the weather symbols on the map; temperatures at the point's own height */
export type PointWeather = { name: string; height_m: number; lon: number; lat: number; days: (DayWeather | null)[] }
export type WeatherPoints = { run: string; dates: string[]; points: PointWeather[] }

// --- The forecast as source.ts condenses MeteoSwiss's files (and caches it in the browser) ---

/** The values of a day at the point's own height; the bundle's (daily.json) then has the hiking hours' rain (mm), highest
 *  chance of rain (%) and sunshine (minutes), all three or none */
export type ForecastDay = [symbol: number | null, precip_mm: number | null, tmin: number | null, tmax: number | null, rain?: number, chance?: number, sun_min?: number]

/** One MeteoSwiss forecast point (station, postcode centre or mountain point) */
export type ForecastPoint = {
  /** Point type and id: together they identify the point */
  kind: number
  id: number
  name: string
  height_m: number
  /** LV95 metres */
  x: number
  y: number
  days: (ForecastDay | null)[]
}

/** Every forecast point; `dates` are local days from today, `run` when MeteoSwiss computed it */
export type ForecastFile = { run: string; dates: string[]; points: ForecastPoint[] }

/** Which forecast point a stage uses (nearest to its line), and its highest and lowest point: in stages.json */
export type StagePoint = {
  id: string
  wx: { kind: number; point: number; top_m: number; low_m: number }
  /** Both trail ends, LV95 */
  ends: XY[]
}

// --- The weather cameras (webcams.ts) ---

/** A MeteoSwiss weather camera: its 3-letter station code, name, height, and its Roundshot camera */
export type WebcamProperties = {
  id: string
  name: string
  height_m: number | null
  /** The Roundshot camera id: backend.roundshot.com/cams/<cam>/thumbnail (or /default) is its latest panorama */
  cam: string
}
export type WebcamFeature = GeoJSON.Feature<GeoJSON.Point, WebcamProperties>
export type WebcamCollection = GeoJSON.FeatureCollection<GeoJSON.Point, WebcamProperties>

// --- Snow depth at the stations (snow.ts) ---

/** A station's latest snow depth: its 3-letter code, name, height, the depth and when it was measured */
export type SnowProperties = {
  id: string
  name: string
  height_m: number | null
  /** The fresh snow's, in the fresh snow stations (freshSnow.ts) */
  depth_cm: number
  /** UTC, ISO */
  time: string
  /** read by an observer once a day at 07:00, or by an automatic station every 10 minutes */
  kind: 'manual' | 'auto'
}
export type SnowCollection = GeoJSON.FeatureCollection<GeoJSON.Point, SnowProperties>

// The snow depth from MeteoSwiss's ICON-CH1 model (ICON-CH2's after its last day): converted at build time (data/weather/snow.py) into the static
// bundle, read by snow.ts. Its rows are equally spaced in Web Mercator y, so the map lays it over its box as is.

/** One day of the model's snow depth */
export type SnowDay = {
  /** YYYY-MM-DD, Swiss */
  day: string
  /** The hour it shows, UTC, ISO */
  time: string
  /** The model it's from (ModelName); missing in older bundles: ICON-CH1 */
  model?: ModelName
  /** Its PNG, in the snow folder */
  file: string
}
/** The model's snow depth files: the run, the grid (its box, like the fog's), the depth per PNG step and the days */
export type SnowIndex = {
  run: string; runs?: ModelRuns; source: string; step_cm: number; grid: FogGridBox; rows: 'mercator'; days: SnowDay[]
  height_step_m?: number; heights?: Record<string, string> // the ground's height in each model, a PNG by its name; none in a bundle from before them
}
/** One day's grid: the PNG values, row 0 north (× step_cm = cm) */
export type SnowGrid = { box: FogGridBox; step_cm: number; values: Uint8Array; ground?: { step_m: number; values: Uint8Array } } // ground: the model's height there

// The sea of fog (Hochnebel), from MeteoSwiss's ICON-CH1 model (ICON-CH2's after its last hour): converted at build time (data/weather/fog.py)
// into the static bundle, read by fog.ts

/** The fog files' grid: WGS84, cell edges; row 0 is the north */
export type FogGridBox = { west: number; south: number; east: number; north: number; width: number; height: number }

/** MeteoSwiss's models, in the order they take the forecast's hours: ICON-CH1 (~1 km, 33 h ahead), then ICON-CH2
 *  (~2 km, to 120 h ahead) */
export type ModelName = 'ICON-CH1' | 'ICON-CH2'
/** Each model's run (UTC, ISO), by its name; missing in older bundles (only ICON-CH1's, the index's `run`) */
export type ModelRuns = Partial<Record<ModelName, string>>

/** One hour of the forecast */
export type FogHour = {
  /** UTC, ISO */
  time: string
  /** The model it's from; missing in older bundles: ICON-CH1 */
  model?: ModelName
  /** Its PNG, in the fog folder */
  file: string
  /** Its cloud deck's PNG (the overcast's cloud top, in `step_m` steps, 0 none); missing in older bundles */
  deck?: string
  /** The Plateau's fog top, metres; null when there's no sea of fog there */
  plateau_m: number | null
  /** The share of the Plateau that is overcast, 0-1 */
  overcast: number
}

/** fog/index.json */
export type FogIndex = { run: string; runs?: ModelRuns; source: string; step_m: number; grid: FogGridBox; hours: FogHour[] }

/** One hour's fog: per grid cell (row 0 north) the fog top in `step_m` steps, 0 none, FOG_OVERCAST overcast */
export type FogGrid = { box: FogGridBox; step_m: number; values: Uint8Array }

/** What a place has: fog up to a height (m), overcast, or neither */
/** What a point has (fogAt); `mix`, from fogNear: the fog's part (0-1) of the fog and overcast around it, blurred */
export type FogAt = { fog: number; top_m: number; overcast: number; mix?: number }

// The wind and the peak gusts, from MeteoSwiss's ICON-CH1 model (ICON-CH2's after its last hour): converted at build time (data/weather/wind.py) into
// the static bundle, read by wind.ts. As the snow's, its rows are equally spaced in Web Mercator y.

/** One hour of the wind */
export type WindHour = {
  /** Swiss time: 8, 10 … 16 */
  hour: number
  /** UTC, ISO */
  time: string
  /** The model it's from; missing in older bundles: ICON-CH1 */
  model?: ModelName
  /** Its RGB PNG, in the wind folder */
  file: string
  /** The highest gust on the grid, km/h */
  max_gust_kmh: number
}
/** One day's hours */
export type WindDay = { day: string; hours: WindHour[] }
/** wind/index.json */
export type WindIndex = { run: string; runs?: ModelRuns; source: string; step_kmh: number; grid: FogGridBox; rows: 'mercator'; days: WindDay[] }
/** One hour's grid, row 0 north: the mean wind (km/h), the direction it blows from (0-255 for 0-360°, 0 north,
 *  clockwise) and the peak gust (km/h) per cell */
export type WindGrid = { box: FogGridBox; speed: Uint8Array; from: Uint8Array; gust: Uint8Array }
/** The wind at a place: the mean wind and the gust (km/h), the direction it blows from (degrees, 0 north) */
export type WindAt = { speed: number; from: number; gust: number }
/** A trail's wind at an hour: the strongest over its points */
export type TrailWindHour = WindAt & { hour: number }
/** A trail's wind over a day: per hour, and the day's highest gust and mean wind */
export type TrailWind = { hours: TrailWindHour[]; gust: number; speed: number }

// Rain, snowfall, cloud cover and thunderstorms, from MeteoSwiss's ICON-CH1 model (ICON-CH2's after its last hour):
// converted at build time (data/weather/clouds.py) into the static bundle, read by clouds.ts. On the wind's grid.

/** One hour of the precipitation */
export type CloudsHour = {
  /** Swiss time: 8, 10 … 16 */
  hour: number
  /** UTC, ISO */
  time: string
  model?: ModelName
  /** Its RGB PNG, in the clouds folder */
  file: string
  /** The heaviest rain on the grid, mm/h */
  max_rain_mm: number
  /** The heaviest snowfall on the grid, mm/h of water */
  max_snow_mm: number
  /** A thunderstorm somewhere on the grid */
  storm: boolean
  /** The low, mid and high cloud cover's RGB PNG; none in a bundle from before they were added */
  layers?: string
  /** The cloud base's 8-bit PNG (m above the ground in the index's base_step_m steps, base_none: none) */
  base?: string
}
/** One day's hours */
export type CloudsDay = { day: string; hours: CloudsHour[] }
/** clouds/index.json */
export type CloudsIndex = {
  run: string
  runs?: ModelRuns
  source: string
  /** A rate's value × step_mm = mm/h */
  step_mm: number
  /** Added to the cloud cover where a thunderstorm is likely */
  storm: number
  /** The ground height's 8-bit PNG and its step, m */
  ground: string
  ground_step_m: number
  base_step_m?: number
  base_none?: number
  grid: FogGridBox
  rows: 'mercator'
  days: CloudsDay[]
}
/** One hour's grid, row 0 north: per cell the rain and the snow (in step_mm mm/h steps), the cloud cover (0-100 %,
 *  plus `storm` where a thunderstorm is likely), the low, mid and high cover (0-100 %), the cloud base (m above the
 *  ground, NaN: none) and the model's ground height (in m) */
export type CloudsGrid = {
  box: FogGridBox
  step_mm: number
  storm: number
  rain: Uint8Array
  snow: Uint8Array
  cloud: Uint8Array
  low: Uint8Array
  mid: Uint8Array
  high: Uint8Array
  base: Float32Array
  ground: Float32Array
}
/** What a place has: rain and snow in mm/h, the cloud cover in %, a thunderstorm */
export type CloudsAt = { rain: number; snow: number; cloud: number; storm: boolean }

/** The bundle's hours of some points (data/weather/forecast.py): per point a list per field, a value per hour of each date */
export type HoursFile = {
  run: string
  dates: string[]
  /** The hours of a day, by their start, Swiss time: 6 is 06:00-07:00 */
  hours: number[]
  fields: string[]
  /** By "kind/id" */
  points: Record<string, (number | null)[][]>
}

/** A day's hours in one: the mean temperature, the rain and the sunshine in all, the highest chance and gust */
export type DaySummary = Pick<HourWeather, 'low' | 'top' | 'rain' | 'chance' | 'sun' | 'gust'>

/** One hour's forecast; any value null where MeteoSwiss has none */
export type HourWeather = {
  /** Its start, Swiss time */
  hour: number
  /** The pictogram number of the 3 hours around it */
  symbol: number | null
  /** °C at the hike's lowest and highest point */
  low: number | null
  top: number | null
  /** Rain and snow, mm: expected, and the most in 9 cases out of 10 */
  rain: number | null
  rain_max: number | null
  /** % chance of rain or snow in the 3 hours around it */
  chance: number | null
  /** Minutes of sunshine */
  sun: number | null
  /** km/h, at the forecast point */
  gust: number | null
  /** The freezing level, m */
  zero: number | null
}
