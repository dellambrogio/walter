# MeteoSwiss

The weather forecast for the next 9 days, for every stage and for a hike while it's drawn: sunshine, rain
and snow, temperatures, freezing level.

**Source:** MeteoSwiss local forecasts (open data, "Source: MeteoSwiss"), about 5,800 forecast points
(stations, postcode centres, mountain points). MeteoSwiss publishes a new forecast every 3 hours, as large
CSV files (about 67 MB together). So the browser doesn't read them: GitHub Actions runs
`data/weather/digest.py` every 3 hours and deploys the condensed result as `weather.json` (one row per
point and day).

In the browser, each stage takes its nearest forecast point (chosen at export time, kept in `stages.json`).
Temperatures are shifted to the stage's heights (0.65 °C per 100 m): the minimum to the highest point, the
maximum to the lowest one.

## Types (`types.ts`)

What comes out:
- `DayWeather`: one day: sun hours, precipitation, min and max temperature, freezing level
- `StageWeather`: the forecast point used, the hike's top and low point, one `DayWeather` per date
- `Weather`: every stage's forecast, with the forecast's dates and run time
- `LineWeather`: the same for one drawn hike
- `WeatherPoints` / `PointWeather`: the points for the weather symbols on the map

What goes in:
- `ForecastFile` / `ForecastPoint` / `ForecastDay`: `weather.json` as `digest.py` writes it
- `StagePoint`: a stage's forecast point and heights, from `stages.json`

## Files

- `api.ts`: `fetchWeather` (every stage), `fetchLineWeather` (a drawn hike), `fetchWeatherPoints` (the map)
- `weather.ts`: the forecast per stage, per line and per point; the weather filter (`dry`, `sunny`,
  `thaw`), our own weather symbols (`Sky`; MeteoSwiss's pictograms may not be reused), text summaries
