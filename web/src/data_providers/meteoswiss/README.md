# MeteoSwiss

The weather forecast for the next days (up to 9), for every stage and for a hike while it's drawn: a
weather type, rain and snow, minimum and maximum temperature. The weather cameras. The snow depth measured at the
stations. The sea of fog.

The rain, snowfall, clouds and storms on the map (ICON-CH1/CH2, see below).

**Source:** MeteoSwiss local forecasts (open data, "Source: MeteoSwiss") on data.geo.admin.ch. About 5,800 forecast
points (stations, postcode centres, mountain points), 9 days, a new run every hour, one CSV file per parameter.

`data/weather/forecast.py` (`just forecast`; on the site about every 3 hours) condenses the newest run into the static
bundle, `forecast/`: `daily.json` (the days of every point, ~0.4 MB gzipped, with the hiking hours' rain, chance of rain and sunshine) and `hours/N.json` (the hours, below).
`source.ts` reads `daily.json` while its run is under 12 hours old. When it's missing or older (the script failed: the site
then has the data Release's copy), the browser makes the same `ForecastFile` itself: it finds the newest run (the STAC index)
and downloads the point list and 4 daily files, about 6 MB (the server doesn't compress them). That is cached in the
browser (IndexedDB, `../../storage/`) for 3 hours; if MeteoSwiss can't be reached, the older cached forecast is used. Days
before today are dropped.

| Parameter | Meaning |
|---|---|
| `jp2000d0` | MeteoSwiss pictogram number for the day (daytime) |
| `rka150p0` | precipitation, mm per local day |
| `tre200pn`, `tre200px` | minimum and maximum temperature per local day, at the point's height |

Each stage takes its nearest forecast point (chosen at export time, kept in `stages.json`). Temperatures are
shifted to the stage's heights (0.65 °C per 100 m): the minimum to the highest point, the maximum to the
lowest one.

**The hiking hours** are 8:00 to 18:00 (`HIKING` in `hours.ts` and in `forecast.py`). A day's rain in Plan and the map's
tips is theirs, and Plan's suggestions go by them: **Dry** is under 1 mm, a chance of rain under 50% and no rain or snow on the day's symbol;
**Sunny** is sunshine for half the daylight in them or more (~4 h in December, 5 h in June), and no rain or snow on the symbol. With
the browser's own download there are no hours: the rain is the whole day's, Dry is under 1 mm of it, Sunny is a sunny symbol.

### Hour by hour (`hours.ts`)

MeteoSwiss's hourly files are ~32 MB each and sorted by time, too big for a browser: only the bundle has the hours, and
without a recent one Plan shows the days alone. `hours/N.json` has the points whose id % 127 is N (~40 kB gzipped),
so a plan reads one file. Per point a list per field, a value for each hour from 06:00 to 20:00 (Swiss time, by its start) of
each date:

| Field | Parameter | Meaning |
|---|---|---|
| `symbol` | `jww003i0` | pictogram number, the 3 hours around the hour |
| `temp` | `tre200h0` | mean temperature, °C at the point's height |
| `rain`, `rain_max` | `rre150h0`, `rreq90h0` | rain and snow, mm: expected, and the 90 % quantile |
| `chance` | `rp0003i0` | chance of rain or snow, %, the 3 hours around the hour |
| `sun` | `sre000h0` | minutes of sunshine |
| `gust` | `fu3010h1` | the peak gust, km/h |
| `zero` | `zprfr0hs` | the freezing level, m, at the hour's start |

MeteoSwiss's times are the *end* of what a value covers, in UTC: `forecast.py` turns them into the hour's start.
`fetchHours` reads a point's file, `dayHours` a day of it at a hike's heights (without the hours over), `daySummary` the day in one line, `freezing` the
day's freezing level in words.

## Weather cameras (`webcams.ts`)

MeteoSwiss's ~36 weather cameras (open data, same host: data.geo.admin.ch, one GeoJSON of ~40 kB in LV95),
cached in the browser for a day. Each is a Roundshot 360° panorama renewed every 10 minutes; the file only
links to it, so we keep the Roundshot camera id and `webcamImage` builds the link to the latest image (a
~990×150 strip for the map's tooltip, a large one to open). The images come straight from roundshot.com.

## Snow depth (`snow.ts`)

The snow depth measured at MeteoSwiss's stations (open data, same host: data.geo.admin.ch), two GeoJSON files in LV95:
- `ch.meteoschweiz.messwerte-gesamtschnee-1d` (~260 kB): ~250 manual stations, read once a day at 07:00 (some with
  the SLF); off season most have no value (99999, time `-`);
- `ch.meteoschweiz.messwerte-schneehoehe-automatisch-10min` (~85 kB): ~75 SwissMetNet stations, every 10 minutes.

`snowStations` merges them: a station without a value, or whose value is over three days old, is left out; a station
in both files (the same 3-letter id, ~35 of them) is kept once, with its newer measurement. Cached in the browser for
30 minutes (only when both files came; the older stations if MeteoSwiss can't be reached). `snowWhen` says when and
how a station measured, for the map's tip. The map layer is `../../layers/snow.ts`.

## Fresh snow (`freshSnow.ts`)

What fell in the 24 hours to 07:00, measured by the observers at the manual stations: one file in the snow depth's form,
`ch.meteoschweiz.messwerte-neuschnee-1d` (~260 kB), merged by the same `snowStations`. A measurement over 36 hours old is left
out: yesterday's stays until today's is in. Cached for 30 minutes. MeteoSwiss's 2 and 3 day totals (`-2d`, `-3d`) aren't
used: fewer stations have them. The map layer is `../../layers/freshSnow.ts`.

## The model's snow depth (`snow.ts`)

The model's snow depth, the layer's raster map: ICON-CH1-EPS's control member, `H_SNOW` (m); for the days after its
last, to the 5th, ICON-CH2-EPS's (see the sea of fog's two models, below). `data/weather/snow.py`
(`just snow`; on the site as the fog) converts the newest run into the static bundle, `snow/`: per day the run
reaches (5 days) its 10:00 hour as an 8-bit greyscale PNG (392 × 245, the fog's box), the depth in 2 cm
steps; and `index.json` (the run, the grid, the days). About 50 kB. Its rows are equally spaced in Web Mercator y, not
in latitude, so the map lays it over its box as one image (a latitude grid would be up to ~1.25 km off in the middle).
`fetchSnowIndex`, `snowDay` (the day's file, null past the run) and `fetchSnowGrid` read it. ~1 km cells: a valley
and its slopes share a value; the model has more snow than the stations at some heights (on 5 Dec 2026 ~40 cm at
1,500-2,000 m where Arosa, 1,845 m, measured 19 cm).

## The wind (`wind.ts`)

The mean wind and the peak gusts at 10 m, for Wind in Weather, Plan's Go? and the ski trails' gusts
filter. ICON-CH1-EPS's control member (ICON-CH2-EPS's after its last hour, to the 5th day): `U_10M`, `V_10M` (m/s, east and north) and `VMAX_10M` (the peak gust over the
hour before). `data/weather/wind.py` (`just wind`; the deploy's regular run, beside the fog and the snow) converts the
newest run into the static bundle, `wind/`: per hour 8, 10, 12, 14 and 16 (Swiss time) of each day the run reaches
one RGB PNG (196 × 123, ~2 km: the snow's grid in 2 × 2 blocks, rows even in Web Mercator y): R the mean wind in
km/h, G the direction it blows from (0-255 for 0-360°, 0 north), B the gust in km/h (255: that much or more); and
`index.json` (the run, the grid, the days and their hours, each with its highest gust). ~55 kB an hour. The wind is
noisy cell to cell, which PNG can't compress: at ~1 km an hour was ~200 kB. `windHour` picks the hour nearest the
one picked (as the fog's), `fetchWindGrid` / `fetchWindDay` read them, `windAt` a point, `trailWind` a ski trail's
day over its sample points (`samples` in `winter_trails.json`, about one per km): per hour the strongest gust among
them, and the day's highest gust and mean wind. A model at ~2 km: stronger than in a forest, and a narrow valley may
have its own wind; 

## Clouds, rain and snow (`clouds.ts`)

The rain, the snowfall, the cloud cover and the thunderstorms, for Clouds in Weather (the weather on the map,
`../../layers/clouds.ts`). ICON-CH1-EPS's control member (ICON-CH2-EPS's after its last hour, to the 5th day):
`TOT_PREC` and `SNOW_GSP` (the total and the snow since the run's start, mm: an hour's rate is what fell over the 2 hours
before it, so only the hours of the wind are needed, 6 to 16; rain is the total less the snow), `CLCT` (the total cloud
cover, %), `LPI` (the lightning potential, J/kg: a storm from 2), `CLCL`, `CLCM` and `CLCH` (the low, mid and high
cover, %) and `CEILING` (the cloud base: m above the ground of the lowest layer covering more than half the sky; ~20,900
where there's none). `data/weather/clouds.py` (`just clouds`; the
deploy's regular run, beside the fog, the snow and the wind) converts the newest run into the static bundle, `clouds/`:
per hour 8, 10, 12, 14 and 16 (Swiss time) one RGB PNG on the wind's ~2 km grid: R the rain, G the snow (0.1 mm/h steps,
255: 25.5 or more), B the cloud cover (0-100) plus 128 where a storm is likely; one RGB PNG of the layers (R low, G
mid, B high, 0-100); one greyscale PNG of the cloud base (50 m steps, 255: none; a cell has one where more than half of
the model's cells in it do); `ground.png`, ICON-CH1's ground height
per cell (20 m steps: where the 3D rain and snow stop falling); and `index.json` (the run, the grid, the days and their
hours, each with its heaviest rain and snow and whether it has a storm). ~55 kB an hour. In 3D the low clouds float at the cloud base above
the ground (at most 2,000 m: where the low ones cover less than half, the base is a higher layer's; 1,500 m without
one), the mid ones at 4,000 m, the high ones at 9,000 m; the rain falls from the base. A bundle from before the layers
(no `layers` in an hour) shows its total cover as low clouds. `cloudsHour` picks the hour
nearest the one picked (as the fog's and the wind's), `fetchCloudsGrid` reads it with the ground, `cloudsAt` a point.
A model at ~2 km, not radar: said so in the legend.

The map's weather symbols (`layers/weather.ts`) are MeteoSwiss's daily pictogram (`sky` in `weather.ts`: the
number's meaning from MeteoSwiss's list of weather symbols, valid for the daytime; not the 00-24 h rain total, which
counts the night). With a time picked in Weather they come from this model instead, where it reaches the day
(`ui/map/useCloudsSky.ts`): `cloudsSky` makes a point's symbol from that hour's values, rain or snow from 0.1 mm/h,
else sun, partly sunny or cloudy from the cloud cover, so they agree with the Clouds layer.

## The sea of fog (`fog.ts`)

MeteoSwiss's ICON-CH1-EPS weather model (open data, CC BY, ~1 km, a run every 3 h, 33 h ahead), then for the hours
after its last ICON-CH2-EPS (~2 km, a run every 6 h, 120 h ahead): today and tomorrow at ~1 km, days 3-5 at ~2 km.
Each hour (the snow's day, the wind's hour) says its `model`, the index each model's run (`runs`); an hour from
ICON-CH2 adds "· ICON-CH2, ~2 km" to the legend's day, and the sources name both runs (`modelRuns`). Without an
ICON-CH2 run online the scripts make ICON-CH1's days only. Both are put on the same grids, so the app reads them
alike (ICON-CH2's cells are bigger: its map is blockier). The browser can't
read its GRIB files, so `data/weather/fog.py` (`just fog`; on the site about every 3 hours) converts
the newest run into the static bundle, `fog/`: per hour 06:00-18:00 Swiss time, an 8-bit greyscale PNG on a ~1 km
WGS84 grid over Switzerland (392 × 245): the fog top in 20 m steps, 0 none, 255 overcast; and `index.json` (the run,
the grid, the hours, each hour's fog top and overcast share on the Plateau). About 200 kB. `just weather` (and the deploy) runs
the fog, snow, wind and clouds scripts sharing one folder of the run's files (`WALTER_ICON_FILES`), so the files
two of them need (CLCL and CLCM: the fog and the clouds) are downloaded once.

The rule, per model cell: fog where the low cloud cover (CLCL) is at least 50 %, the mid cloud (CLCM) under 50 %, and
the cloud top (CDCT) above the ground and at most 2,500 m; its top is CDCT, smoothed over the fog cells around it.
Overcast: other thick low or mid cloud (deep cloud from the ground up, or a layer above the fog), lone cells left
out. Checked against sunmap.ch on 5 Dec 2026: mostly the same regions under fog or cloud; it doesn't see what webcams
see (sunmap corrects the model with them, we don't).

`fogHour` picks the hour shown for a day (10:00, else the nearest), `fetchFogGrid` decodes its PNG, `fogAt` gives a
point's fog share, overcast share and fog top (blended between cells), `fogNear` the same for drawing (the fog reaching a little past
its ~1 km cells, so the ground decides where it ends), `fogLegend` the fog's row in the map's legend. The map layer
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
- `SnowCollection` / `SnowProperties`: the snow depth at the stations
- `SnowIndex` / `SnowDay` / `SnowGrid`: the model's snow depth files and one day's grid
- `CloudsIndex` / `CloudsDay` / `CloudsHour`: the rain and snow files' index; `CloudsGrid`: one hour's grid; `CloudsAt`: what a point has
- `FogIndex` / `FogHour` / `FogGridBox`: the fog files' index; `FogGrid`: one hour's grid; `FogAt`: what a point has

In between:
- `ForecastFile` / `ForecastPoint` / `ForecastDay`: the condensed forecast (`daily.json`, or what `source.ts` makes and caches)
- `HoursFile`: a file of hours; `HourWeather`: one hour at a hike
- `StagePoint`: a stage's forecast point and heights, from `stages.json`

## Files

- `api.ts`: `fetchWeather` (every stage), `fetchLineWeather` (a drawn hike), `fetchWeatherPoints` (the map); the snow
  depth (`fetchSnow`, `snowWhen`; the model's: `fetchSnowIndex`, `snowDay`, `fetchSnowGrid`); the fog
  (`fetchFogIndex`, `fetchFogGrid`, `fogHour`, `fogAt`, `fogLegend`)
- `fog.ts`: reading the fog files from the bundle
- `clouds.ts`: the rain, snow, clouds and storms (from the bundle): an hour's grid, a point's weather, its row in the map's legend
- `snow.ts`: the snow depth at the stations (downloading, merging, caching) and the model's (from the bundle)
- `source.ts`: the days: from the bundle, else downloading MeteoSwiss's files, condensing, caching
- `hours.ts`: the hours (from the bundle), the hiking hours
- `height.ts`: a temperature at another height
- `wind.ts`: the wind and gusts (from the bundle): an hour's grid, a point's and a trail's wind, its row in the map's legend
- `weather.ts`: the forecast per stage, per line and per point; the weather filter (`dry`, `sunny`), our own
  weather types (`Sky`: from the precipitation, else the pictogram number; MeteoSwiss's pictograms
  themselves may not be reused), text summaries

## Links to their site and app

`pages.ts` makes the address of a forecast point's page on www.meteoswiss.admin.ch: `local-forecasts/<name>/<postcode>.html`, a mountain's
without a postcode. Checked in January 2027 against the site's sitemap: all 4071 postcode points but 7 and 617 of the 631 mountain points have
one; the weather stations mostly don't (the nearest place's then). The page needs the right name: a postcode alone is a 404.

There's no known deep link into the MeteoSwiss app (`ch.admin.meteoswiss`) for a place. On iOS its universal links
(`/.well-known/apple-app-site-association`) are only the hazards page and the blog. On Android `assetlinks.json` allows the whole site, but which
pages the app takes is in the app, not checked.
