# Data pipeline

Scripts that turn the raw exports into GeoJSON or load them into PostGIS. Run them from the repo root with the
project venv: `python3 -m venv .venv && .venv/bin/python -m pip install -r data/requirements.txt`.

| Script | Input | Output |
|---|---|---|
| `data/preprocessing/load_schweizmobil.py` (`just load-schweizmobil`) | `data/ref/wanderland_2056.gpkg` (geo.admin STAC, `ch.astra.wanderland`) | PostGIS `sm_route`, `sm_stage`, `sm_stage_profile` |
| `data/preprocessing/load_winter.py` (`just load-winter`) | snowshoe and winter hiking trails (geo.admin STAC; downloaded when missing) | the same tables, each trail a route with one stage |
| `data/preprocessing/download_tlm_strassen.py` (`just download-tlm`) | swissTLM3D (geo.admin STAC) | `data/ref/swisstlm3d/`: roads and paths, lifts |
| `data/preprocessing/load_trails.py` (`just load-trails`) | swissTLM3D roads and paths | PostGIS `trail_vertex`, `trail_edge`: the routing graph for drawing hikes |
| `experimental/prototype/schweizmobil_routes.py` | `data/ref/wanderland_2056.gpkg` | `experimental/processed/schweizmobil_routes.geojson` |
| `data/export/export_static.py` (`just export-static`) | the PostGIS tables | `data/processed/static/`: the site's data bundle |
| `data/export/release.py` (`just fetch-data`, and run by `just publish-data`) | the GitHub Release named in `data/release.txt` | `data/processed/static/`: the published bundle, without building it; before publishing, checks that the new one hasn't lost anything |
| `data/export/schweizmobil_routes.py` (run by `export_static.py`) | `data/ref/{veloland,mountainbikeland,skatingland}_2056.gpkg` (geo.admin STAC, `ch.astra.*`; downloaded when missing) | `rides/{sport}.{number}.json`: each route's length, climb, difficulty, stages, profile, surfaces and traffic (ARE's traffic model, `data/ref/belastung-personenverkehr-strasse_2056.gpkg`, `ch.are.*`, downloaded when missing); `sports/{cycling,mtb,skating}.geojson`: the routes' lines, with the numbers and names of the routes on each |
| `data/export/myswitzerland.py` (run by `export_static.py`) | Switzerland Tourism open data API (needs a key, see [API keys](../doc/api-keys.md)) | `myswitzerland.json`: stage descriptions and credited photos |
| `data/weather/fog.py`, `snow.py`, `wind.py`, `clouds.py` (`just weather`) | MeteoSwiss ICON-CH1-EPS, then ICON-CH2-EPS for days 3-5 (data.geo.admin.ch STAC, GRIB2; grids cached in `data/raw/icon/`) | `data/processed/static/{fog,snow,wind,clouds}/`: PNGs per hour or day and `index.json`; kept by `just export-static`, made afresh by every deploy |
| `data/weather/ways.py` (`just ways`) | the bundle's stages and rides, the closures from geo.admin.ch | `ways/index.json`: the closures on each stage and its rough line, for the sort Best for this day; `ways/rides.json`: the same for the cycling, mountain bike and skating routes, by stage, with their facts, for the panel Good rides |
| `data/webcam/crawl.py` (`just webcams`) | webcam links from OpenStreetMap, SchweizMobil and the websites of the bundle's places | `data/webcam/results/`, and `webcams.geojson` in the bundle (see [data/webcam/README.md](webcam/README.md)); `just webcams-ui` shows its database |
| `data/viewpoint/viewpoints.py` (`just viewpoints`, and run by `export_static.py`) | OpenStreetMap's viewpoints, swissALTIRegio, the bundle's peaks, hotels, sights and lifts | `data/viewpoint/raw/viewpoints.db`: each one's view and score; `places/viewpoints.geojson` in the bundle (see [data/viewpoint/README.md](viewpoint/README.md)); `just viewpoints-ui` shows it |
| `experimental/ingest/detect_hikes.py` | Timeline export, `experimental/raw/Timeline_full.json` | `experimental/processed/walks.geojson`: walks with stats and a `kind` (hike / long_walk / walk) |
| `experimental/ingest/load_hikes.py` (`just load-hikes`) | `experimental/processed/walks.geojson` | PostGIS `my_hike` |
| `experimental/ingest/swisstopo_tours.py` | swisstopo app GPX exports, `experimental/raw/swisstopo/` | `experimental/processed/swisstopo_tours.geojson` |
| `experimental/travel/trim_gtfs.py` (`just otp-build`) | Swiss GTFS feed, `data/ref/otp/gtfs.zip` | the trimmed feed and the OpenTripPlanner graph |
| `experimental/travel/travel_times.py` (`just travel-times`) | stages, start station from `experimental/travel/config.local.json`, OTP (`just otp`) | PostGIS `sm_stage_travel` |
| `experimental/export/export_personal.py` (`just export-personal`) | `my_hike`, `sm_stage_travel` | `experimental/processed/`: `hikes.geojson`, `travel.json`, not used by the app |
| `experimental/prototype/build_hikes_map.py` | walks, tours, routes above | `experimental/processed/hikes_map.html`, a standalone Leaflet map |

To get the Timeline export: on Android, *Settings → Location → Location services → Timeline → Export
Timeline data*; on iOS, *Google Maps → Settings → Personal content → Export Timeline data*.

## My own travel times

For my own travel times only (`experimental/travel/`): copy `config.example.json` there to `config.local.json` (git-ignored) and
set the station trips start and end at (`travel.from_station`) and when you usually travel. The app itself asks
for the start station in its settings and keeps it in the browser.
