# How the weather works

Where Walter's weather comes from, how it gets to the browser and what each part of the app does with it. The details per
source (parameters, file formats, thresholds) are in the
[MeteoSwiss README](../app/src/data_providers/meteoswiss/README.md).

## In short

Walter has no server. All the weather is MeteoSwiss's open data, and it reaches the app in two ways:

- **From the bundle:** files too big or too awkward for a browser (GRIB model runs, ~32 MB CSVs) are condensed by Python scripts
  when the site is deployed, into small JSON and PNG files next to the app.
- **Live:** the browser reads small files straight from MeteoSwiss (`data.geo.admin.ch`).

```
MeteoSwiss local forecast ──> forecast.py ──> forecast/daily.json ────> days: panels, filters, map symbols
  (CSV, ~5,800 points)                   └──> forecast/hours/N.json ──> hours: Hour by hour, the Plan
              └── live, when the bundle's is old ──────────────────────> days only

MeteoSwiss ICON-CH1/CH2 ────> fog.py, snow.py, wind.py, clouds.py ────> map layers, wind in the panels,
  (GRIB, a grid over the Alps)      (index.json + a PNG per hour)        map symbols at a picked time

MeteoSwiss measurements, cameras ── live ─────────────────────────────> snow depth, fresh snow, webcams
```

## Two kinds of forecast

| | Local forecast | ICON-CH1 / ICON-CH2 |
|---|---|---|
| What | values for ~5,800 places | a weather model's grid |
| Reach | up to 9 days | ICON-CH1 ~33 hours, then ICON-CH2 to the 5th day |
| Detail | per point, hourly and daily | ~1 km (CH1) and ~2 km (CH2); wind and clouds are kept at ~2 km |
| Used for | a hike's forecast, the filters, the map's symbols | fog, snow depth, wind, clouds, rain, snowfall, storms |

They are separate products, so they can disagree: the Clouds layer may show rain where a hike's panel says dry.

## Making the data

The scripts are in `data/weather/`, and each writes one folder of the bundle:

| Script | Recipe | Folder | Holds |
|---|---|---|---|
| `forecast.py` | `just forecast` | `forecast/` | the days of every point, and their hours from 06:00 to 20:00 |
| `fog.py` | `just fog` | `fog/` | the fog's top, per hour |
| `snow.py` | `just snow` | `snow/` | the snow depth, per day |
| `wind.py` | `just wind` | `wind/` | mean wind, direction and gusts, every 2 hours from 8:00 to 16:00 |
| `clouds.py` | `just clouds` | `clouds/` | rain, snowfall, cloud cover, cloud base and storms, at the wind's hours |

- `just weather` runs all five, and `avalanches.py` and `accidents.py` (the SLF's avalanche bulletin and accidents, for the Avalanches layer: `app/src/data_providers/slf/README.md`). The files two of them need are downloaded once.
- A script replaces its folder only when everything worked, so a failed run never leaves half a forecast.
- The model's values are stored as the colours of small PNGs, a pixel per cell. The browser decodes them back into numbers.
- The hours are split into 127 files by point id, so a panel downloads only one (~40 kB).
- MeteoSwiss's hourly values are stamped in UTC with the *end* of what they cover. `forecast.py` turns that into the hour's start in
  Swiss time, summer and winter time included.

### On the site

The Deploy workflow (`.github/workflows/deploy.yml`) runs the same scripts. An outside cron job starts it every 3
hours ([cron-jobs.md](cron-jobs.md)), and it goes on only when there is a newer fog, snow, wind or clouds run than the site's,
as most times. The local forecast alone doesn't start it: it is refreshed along with the others. What the scripts make is kept, and a
push to `main` puts the site online with it, without making it again or waiting for MeteoSwiss (unless a script has changed).

### On your computer

Nothing refreshes the local bundle by itself: run `just weather` for today's forecast. `just weather-check` says if it's missing or from
before today.

## A hike's forecast

The code is in `app/src/data_providers/meteoswiss/`.

1. **Get the days** (`source.ts`). `forecast/daily.json` if its run is under 12 hours old. Else the browser's own copy if it is
   under 3 hours old, else MeteoSwiss's four daily files (~6 MB), condensed to the same form. If that fails too, the older copy.
2. **Find the place** (`weather.ts`). A SchweizMobil stage has its forecast point in `stages.json`, chosen when the data is exported.
   A hike you drew, a ski trail or a centre takes the point nearest to its line.
3. **Shift the temperatures.** The point is rarely at the hike's height, so 0.65 °C is taken off per 100 m up. A day's minimum is given
   at the hike's highest point, its maximum at the lowest. An hour has both: `1…7°` is the top and the low point at the same time.
4. **Get the hours** (`hours.ts`, `useHours.ts`), only when a panel needs them. They exist only in the bundle: without a run under 12 hours
   old, the app shows the days alone.

The symbol (sunny, partly sunny, cloudy, rain, snow) is our own, from MeteoSwiss's pictogram number: their drawings may not be reused.

## Where it shows

| Where | What it uses | Code (`app/src/`) |
|---|---|---|
| **Weather** in a panel | the days; tap one for its hours | `ui/sections/WeatherSection.tsx`, `WeatherHours.tsx` |
| **Plan** in a panel | the hours from the hike's start to its end, or until the way back leaves | `ui/trip/PlanCalendar.tsx` |
| Weather filters | the hiking day: *Dry* is under 1 mm, *Sunny* a sunny symbol | `meets` in `weather.ts` |
| **Weather** layer (symbols) | the day's symbol; with a time picked in the dock, the model's at that hour | `layers/weather.ts`, `ui/map/useCloudsSky.ts` |
| **Clouds** layer | ICON: clouds, rain, snowfall, storms | `layers/clouds.ts` |
| **Fog** layer | ICON: ground below the fog's top is in the fog | `layers/fog.ts`, `fogSea.ts` |
| **Wind** layer, and wind on ski trails and centres | ICON: wind and gusts at 10 m | `layers/wind.ts`, `trailWind` in `wind.ts` |
| **Snow depth** layer | ICON for the map, measurements for the stations | `layers/snow.ts` |
| **Fresh snow** layer | measured at the stations, the 24 hours to 07:00 | `layers/freshSnow.ts` |

The dock's day and time drive most of it: the day picks the forecast's day, and the time picks the nearest hour the model has. In
**Hour by hour** a picked time highlights its hour; without one, the **Day** line is highlighted. The Plan instead follows the
connection you pick.

## When something is missing

| What happened | What you see |
|---|---|
| `forecast.py` failed or the site is old | the days, read live from MeteoSwiss; no hours |
| MeteoSwiss can't be reached either | the browser's older copy, else no weather |
| A model script failed | the data Release's fog and snow, which may be old; no wind or clouds if the Release has none |
| The day is past the forecast | no weather for it |

## Limits worth knowing

- **It's one point's forecast.** A long hike over a pass has one symbol and one rain amount.
- **The two temperatures aren't "now":** they are the hike's highest and lowest point, not where you'd be at that hour.
- **Symbol and rain can seem to disagree:** the hourly symbol and the chance of rain cover 3 hours, the amount one.
- **The day's rain counts the night,** from midnight to midnight; its symbol is for the daytime.
- **It's a model, not radar:** showers can be off in place and time, and a narrow valley may have its own wind.

## Changing it

- Tests: `data/weather/tests/` for the scripts, `*.test.ts` beside the app's files.
- The number of hour files (127) is set in both `forecast.py` and `hours.ts`: change them together.
- `daily.json` has two makers, `forecast.py` and `digest` in `source.ts`: they must give the same form.
- Test cases by hand: `qa/testcases/02-hike-card-and-plan.md`, SP-33 (Check) and SP-34 (the day over the steps).

Source: MeteoSwiss. The ICON models are CC BY; see [data-providers.md](data-providers.md) for every source's terms.
