# MeteoSwiss

The weather forecast for the next days (up to 9), for every stage and for a hike while it's drawn: a
weather type, rain and snow, minimum and maximum temperature.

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

## Types (`types.ts`)

What comes out:
- `DayWeather`: one day: pictogram number, precipitation, min and max temperature
- `StageWeather`: the forecast point used, the hike's top and low point, one `DayWeather` per date
- `Weather`: every stage's forecast, with the forecast's dates and run time
- `LineWeather`: the same for one drawn hike
- `WeatherPoints` / `PointWeather`: the points for the weather symbols on the map
- `WebcamCollection` / `WebcamProperties`: the weather cameras

In between:
- `ForecastFile` / `ForecastPoint` / `ForecastDay`: the condensed forecast `source.ts` makes and caches
- `StagePoint`: a stage's forecast point and heights, from `stages.json`

## Files

- `api.ts`: `fetchWeather` (every stage), `fetchLineWeather` (a drawn hike), `fetchWeatherPoints` (the map)
- `source.ts`: downloading MeteoSwiss's files, condensing, caching
- `weather.ts`: the forecast per stage, per line and per point; the weather filter (`dry`, `sunny`), our own
  weather types (`Sky`: from the precipitation, else the pictogram number; MeteoSwiss's pictograms
  themselves may not be reused), text summaries
