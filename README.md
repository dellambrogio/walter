# Walter

Find and plan day hikes in Switzerland on swisstopo maps: every SchweizMobil hiking stage, filtered by
distance, time, ascent and difficulty, with the weather and the train connections for the day you pick.

**Live: [heywalter.ch](https://heywalter.ch/)**

![Walter: search, pick a hike, see it in 3D, the trail closures, draw and save your own hike](assets/walter.gif)

[Video (MP4)](assets/walter.mp4)

![Walter in 3D: Via Alpina stage 11, Grindelwald → Wengen → Lauterbrunnen, below the Eiger, Mönch and Jungfrau, with the elevation profile and the weather](assets/screenshot-3d.jpg)

## What it does

- **Search and filter** (top left): hikes and places, with chips for distance, time, ascent, fitness, technique,
  the journey from your start station, and Favourites.
- **A hike's details** (right): stats, elevation profile, the MeteoSwiss forecast, the connections there and back
  on the hiking day and a plan of the whole day. Its star makes it a favourite (kept in the browser).
- **The dock** (bottom): the hiking day, base map, SchweizMobil routes (also the snowshoe and winter hiking
  trails), hiking trails (with closures and detours, slopes over 30° and wildlife areas), My Hikes, services,
  places along the way, settings and map credits.
- **Weather on the map**: MeteoSwiss's ICON-CH1 and ICON-CH2 models for up to 5 days: the sea of fog (a white
  surface the summits rise out of in 3D), the snow depth (stations and model), the fresh snow (stations), the wind, and clouds with rain,
  snow and thunderstorms.
- **My Hikes**: draw your own hike on the hiking trails, with the same details as a stage; save it in the
  browser, edit it, share it as a link.
- **Look at**: click where you'd stand and what you look at; the map turns to eye level there and names the peaks
  you can see.
- **2D / 3D** and zoom (Map view, at the dock's right end).

## How it runs

A static site with no server of its own, on GitHub Pages. Everything runs in the browser; connections
(transport.opendata.ch), the trip's line (Open Journey Planner), the weather (MeteoSwiss) and photos (Wikimedia
Commons, Mapillary) are asked by the browser. The data bundle is built locally and published as a GitHub
Release; the Deploy workflow builds the site with it and refreshes the fog, snow, wind and clouds whenever
MeteoSwiss has a newer run (see [doc/cron-jobs.md](doc/cron-jobs.md)).

```
your machine                         GitHub                                browser
data scripts + PostGIS  ─ export ─►  Release (data bundle)  ─┐
                                     Actions: deploy.yml  ◄──┘  ────────►  heywalter.ch
                                       push to main                         ◄── MeteoSwiss, timetables, …
```

It started as a personal hiking map from a Google Maps Timeline history; that part (finding the hikes in it,
the "My hikes" layer) stays local and never goes on the site.

## Quick start

Needs Docker (with Compose v2.24+), Node 24, the project venv (below) and [just](https://just.systems).

```bash
just export-static     # build database -> data/processed/static
just weather           # MeteoSwiss's newest runs -> fog, snow depth, wind, clouds and local forecast in the bundle
just dev               # the app on http://localhost:5173/ with hot reload
just test              # vitest + pytest
just publish-data      # upload the bundle as a GitHub Release (writes data/release.txt; commit it)
just deploy            # merge the branch into main, push, and follow the Pages deploy
just android           # install the Android app (it opens the live site) on the phone connected by USB
just                   # list all tasks
```

The local fog, snow, wind and clouds aren't refreshed by anything else and cover only ~33 hours: run
`just weather` before working on the app on a new day. Details on the app: [app/README.md](app/README.md);
test cases: [qa/README.md](qa/README.md).

## Versions

The app's version is `version` in `app/package.json` (shown in About, with the commit and build date). Bump it
for a release worth noting, and always with a store migration: each browser keeps the newest version it ran
(`walter.version`) and at start runs the newer migrations in `app/src/storage/migrations/` (its README says how
to add one). Migrations must be safe to run twice.

What's new is in [doc/release-notes.md](doc/release-notes.md) (older versions in [doc/release-notes-archive.md](doc/release-notes-archive.md)): add to its Unreleased section as you go, and give
it the version and date when you bump it.

## Data pipeline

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
| `data/export/myswitzerland.py` (run by `export_static.py`) | Switzerland Tourism open data API (needs a key, see Configuration) | `myswitzerland.json`: stage descriptions and credited photos |
| `data/weather/fog.py`, `snow.py`, `wind.py`, `clouds.py` (`just weather`) | MeteoSwiss ICON-CH1-EPS, then ICON-CH2-EPS for days 3-5 (data.geo.admin.ch STAC, GRIB2; grids cached in `data/raw/icon/`) | `data/processed/static/{fog,snow,wind,clouds}/`: PNGs per hour or day and `index.json`; kept by `just export-static`, made afresh by every deploy |
| `data/webcam/crawl.py` (`just webcams`) | webcam links from OpenStreetMap, SchweizMobil and the websites of the bundle's places | `data/webcam/results/`, and `webcams.geojson` in the bundle (see [data/webcam/README.md](data/webcam/README.md)); `just webcams-ui` shows its database |
| `data/viewpoint/viewpoints.py` (`just viewpoints`, and run by `export_static.py`) | OpenStreetMap's viewpoints, swissALTIRegio, the bundle's peaks, hotels, sights and lifts | `data/viewpoint/raw/viewpoints.db`: each one's view and score; `places/viewpoints.geojson` in the bundle (see [data/viewpoint/README.md](data/viewpoint/README.md)); `just viewpoints-ui` shows it |
| `experimental/ingest/detect_hikes.py` | Timeline export, `experimental/raw/Timeline_full.json` | `experimental/processed/walks.geojson`: walks with stats and a `kind` (hike / long_walk / walk) |
| `experimental/ingest/load_hikes.py` (`just load-hikes`) | `experimental/processed/walks.geojson` | PostGIS `my_hike` |
| `experimental/ingest/swisstopo_tours.py` | swisstopo app GPX exports, `experimental/raw/swisstopo/` | `experimental/processed/swisstopo_tours.geojson` |
| `experimental/travel/trim_gtfs.py` (`just otp-build`) | Swiss GTFS feed, `data/ref/otp/gtfs.zip` | the trimmed feed and the OpenTripPlanner graph |
| `experimental/travel/travel_times.py` (`just travel-times`) | stages, start station from `experimental/travel/config.local.json`, OTP (`just otp`) | PostGIS `sm_stage_travel` |
| `experimental/export/export_personal.py` (`just export-personal`) | `my_hike`, `sm_stage_travel` | `experimental/processed/`: `hikes.geojson`, `travel.json`, not used by the app |
| `experimental/prototype/build_hikes_map.py` | walks, tours, routes above | `experimental/processed/hikes_map.html`, a standalone Leaflet map |

To get the Timeline export: on Android, *Settings → Location → Location services → Timeline → Export
Timeline data*; on iOS, *Google Maps → Settings → Personal content → Export Timeline data*.

## Configuration

For my own travel times only (`experimental/travel/`): copy `config.example.json` there to `config.local.json` (git-ignored) and
set the station trips start and end at (`travel.from_station`) and when you usually travel. The app itself asks
for the start station in its settings and keeps it in the browser.

### Secrets

Each key is read from its environment variable, else from its file in `.secrets/` (git-ignored). Without one,
everything works except what it's for.

| Key | Local file | Environment / repository secret | Used by | Public? | Without it |
|---|---|---|---|---|---|
| MySwitzerland | `.secrets/developer.myswitzerland.io` | `MYSWITZERLAND_API_KEY` (local only) | `just export-static` | no: the terms forbid passing it on | no stage descriptions |
| Open Journey Planner 2.0 | `.secrets/opentransportdata.swiss` | `OJP_API_KEY` | `vite build` / `just dev` | yes, in the site's JavaScript | no trip line on the map |
| Mapillary | `.secrets/mapillary.access.token` | `MAPILLARY_TOKEN` | `vite build` / `just dev` | yes, in the site's JavaScript | no street-level photos |

- **MySwitzerland**: sign up at https://developer.myswitzerland.io/sign-up/ (the key comes by email).
- **Open Journey Planner**: register at https://api-manager.opentransportdata.swiss, create an application
  subscribed to the OJP 2.0 API and copy its token (not the hash). Sent as `Authorization: Bearer <key>`.
- **Mapillary**: at https://www.mapillary.com/dashboard/developers register an application with Read access and
  copy its **Client token** (starts with `MLY|`), not the Client secret: that one works for map tiles but its
  photo searches come back empty.

The two public keys are free keys for open data, limited by the APIs' quotas; the deploy workflow passes the
repository secrets to the build. To set one, or replace it after it leaked or was revoked:

```bash
tr -d ' \n\r' < .secrets/opentransportdata.swiss | gh secret set OJP_API_KEY
gh workflow run deploy.yml   # rebuild the site with it
```

## Repo layout

```
app/            web app: the static site (React)
data/infra/     docker compose for the local build database (PostGIS)
data/db/        build database schema (schema.sql)
data/preprocessing/  prepare public Swiss data
data/export/    the site's data bundle
data/weather/   fog, snow depth, wind and clouds from MeteoSwiss's ICON models
data/webcam/    webcam crawler
data/raw/       download caches        ┐
data/ref/       downloaded open data   ├ git-ignored
data/processed/ the app's data bundles ┘
doc/            release notes, data providers, cron setup
qa/             test cases, their AI runner (just qa) and the results in the browser (just qa-ui)
perf/           performance runner (just perf) and its results (git-ignored) in the browser (just perf-ui)
assets/runner/  demo recording
experimental/   scripts the app does not use: ingest/ (personal data: Timeline, GPX), travel/ (my
                travel times, with OpenTripPlanner), export/ (my hikes and travel times), weather/ (forecast digest),
                prototype/ (standalone Leaflet map); their inputs in raw/, what they generate in processed/ (both git-ignored)
```

## Privacy

Timeline data contains home, work and every place visited. It stays on this machine: `experimental/raw/`,
`experimental/processed/` and `config.local.json` are git-ignored (as `data/raw/`, `data/ref/` and `data/processed/`
are), and what the scripts there make (for example `hikes_map.html`) contains personal locations, so don't publish it.

The site and its data Release hold public Swiss data only. My hikes and travel times are only in `experimental/`:
the app doesn't read them and `just dev` doesn't serve them; the deploy workflow fails if a `personal/` folder ends up
in the site. A visitor's My Hikes, favourites and start station
stay in their browser; to look up connections, the start station, the hike's start and end and the time go to
transport.opendata.ch, and a picked connection's stop ids and times to opentransportdata.swiss.

Visits are counted with [Umami Cloud](https://umami.is), without cookies: that Walter was opened, and the names of the
features used (activity, layers, Plan, Flyover…), never which hike, station or place. Only on heywalter.ch, and not for
who switched it off (Data → User data) or whose browser sends Do Not Track. What's sent is all in
[`app/src/analytics/`](app/src/analytics/), with Umami's website id (`WEBSITE_ID`; empty, nothing is counted).

## Data and licences

- MeteoSwiss local forecasts and ICON models: open data, source "MeteoSwiss".
- swisstopo base maps, swissTLM3D and swissALTI3D: open government data, "© swisstopo".
- SchweizMobil routes (`ch.astra.wanderland`) and the snowshoe and winter hiking trails
  (`ch.astra.schneeschuhwanderwege`, `ch.astra.winterwanderwege`) via geo.admin.ch: open use with source,
  "© FEDRO / SchweizMobil".
- Stage descriptions from SchweizMobil via Switzerland Tourism's open data
  ([terms](https://developer.myswitzerland.io/terms-and-conditions/)): CC BY-SA 4.0, credited to SchweizMobil
  with a link to the stage. Their photos keep their own copyright: only those with a copyright holder are shown,
  credited.
- Wikimedia Commons photos: each with its own licence and author, shown with the photo.
