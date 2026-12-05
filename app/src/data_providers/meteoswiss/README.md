# MeteoSwiss

The weather forecast for the next days (up to 9), for every stage and for a hike while it's drawn: a
weather type, rain and snow, minimum and maximum temperature. The weather cameras. The sea of fog.

**Source:** MeteoSwiss local forecasts (open data, "Source: MeteoSwiss") on data.geo.admin.ch, read by the
browser itself: no server or GitHub Action of ours. About 5,800 forecast points (stations, postcode
centres, mountain points). MeteoSwiss publishes a new run every 3 hours, one CSV file per parameter.

`source.ts` finds the newest run (the STAC index), downloads the point list and 4 daily files, about 6 MB
(the server doesn't compress them), and condenses them into a small `ForecastFile`. That is cached in the
browser (IndexedDB, `../../storage/`) for 3 hours; if MeteoSwiss can't be reached, the older cached
forecast is used.

| Parameter | Meaning |
|---|---|
| `jp2000d0` | MeteoSwiss pictogram number for the day (daytime) |
| `rka150p0` | precipitation, mm per local day |
| `tre200pn`, `tre200px` | minimum and maximum temperature per local day, at the point's height |

Each stage takes its nearest forecast point (chosen at export time, kept in `stages.json`). Temperatures are
shifted to the stage's heights (0.65 °C per 100 m): the minimum to the highest point, the maximum to the
lowest one.

**Not available** in the browser: sunshine hours and the freezing level only exist as hourly files (30+ MB
each). `data/weather/digest.py` can condense those for a scheduled GitHub Action, if we want them back later.

## Weather cameras (`webcams.ts`)

MeteoSwiss's ~36 weather cameras (open data, same host: data.geo.admin.ch, one GeoJSON of ~40 kB in LV95),
cached in the browser for a day. Each is a Roundshot 360° panorama renewed every 10 minutes; the file only
links to it, so we keep the Roundshot camera id and `webcamImage` builds the link to the latest image (a
~990×150 strip for the map's tooltip, a large one to open). The images come straight from roundshot.com.

## The sea of fog (`fog.ts`)

MeteoSwiss's ICON-CH1-EPS weather model (open data, CC BY, ~1 km, a run every 3 h, 33 h ahead). The browser can't
read its GRIB files, so `data/weather/fog.py` (`just fog`, by hand for now; a scheduled GitHub Action later) converts
the newest run into the static bundle, `fog/`: per hour 06:00-18:00 Swiss time, an 8-bit greyscale PNG on a ~1 km
WGS84 grid over Switzerland (392 × 245): the fog top in 20 m steps, 0 none, 255 overcast; and `index.json` (the run,
the grid, the hours, each hour's fog top and overcast share on the Plateau). About 200 kB.

The rule, per model cell: fog where the low cloud cover (CLCL) is at least 50 %, the mid cloud (CLCM) under 50 %, and
the cloud top (CDCT) above the ground and at most 2,500 m; its top is CDCT, smoothed over the fog cells around it.
Overcast: other thick low or mid cloud (deep cloud from the ground up, or a layer above the fog), lone cells left
out. Checked against sunmap.ch on 5 Dec 2026: mostly the same regions under fog or cloud; it doesn't see what webcams
see (sunmap corrects the model with them, we don't).

`fogHour` picks the hour shown for a day (10:00, else the nearest), `fetchFogGrid` decodes its PNG, `fogAt` gives a
point's fog share, overcast share and fog top (blended between cells), `fogNote` the map's note. The map layer
(`../../layers/fog.ts`) makes 2D tiles in the browser: each pixel's ground height (the 3D terrain tiles) against the
fog top; in 3D a surface at the top (`../../layers/fogSea.ts`).

## Types (`types.ts`)

What comes out:
- `DayWeather`: one day: pictogram number, precipitation, min and max temperature
- `StageWeather`: the forecast point used, the hike's top and low point, one `DayWeather` per date
- `Weather`: every stage's forecast, with the forecast's dates and run time
- `LineWeather`: the same for one drawn hike
- `WeatherPoints` / `PointWeather`: the points for the weather symbols on the map
- `WebcamCollection` / `WebcamProperties`: the weather cameras
- `FogIndex` / `FogHour` / `FogGridBox`: the fog files' index; `FogGrid`: one hour's grid; `FogAt`: what a point has

In between:
- `ForecastFile` / `ForecastPoint` / `ForecastDay`: the condensed forecast `source.ts` makes and caches
- `StagePoint`: a stage's forecast point and heights, from `stages.json`

## Files

- `api.ts`: `fetchWeather` (every stage), `fetchLineWeather` (a drawn hike), `fetchWeatherPoints` (the map); the fog
  (`fetchFogIndex`, `fetchFogGrid`, `fogHour`, `fogAt`, `fogNote`)
- `fog.ts`: reading the fog files from the bundle
- `source.ts`: downloading MeteoSwiss's files, condensing, caching
- `weather.ts`: the forecast per stage, per line and per point; the weather filter (`dry`, `sunny`), our own
  weather types (`Sky`: from the precipitation, else the pictogram number; MeteoSwiss's pictograms
  themselves may not be reused), text summaries
