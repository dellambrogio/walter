# Walter

Turn a Google Maps Timeline history into a personal hiking map: find the hikes in it, show them over
swisstopo maps, and track how much of the Swiss hiking network (SchweizMobil routes, swissTLM3D trails)
has been covered.

Status: data validation (M0) and the web app skeleton (W0).

![Walter in 3D: Via Alpina stage 11, Grindelwald → Lauterbrunnen, with lifts, elevation profile, weather and photos](assets/screenshot-3d.jpg)

## The app

A static site with no server of its own, on GitHub Pages: **https://dellambrogio.github.io/walter/**.
Everything runs in the browser: the stage list and filters, routing a drawn hike on the trails, the weather
per stage. Connections (transport.opendata.ch) and photos (Wikimedia Commons) are asked by the browser.
Planned hikes and the start station stay in the visitor's browser.

```
your machine                         GitHub                                browser
data scripts + PostGIS  ─ export ─►  Release (data bundle)  ─┐
                                     Actions: deploy.yml  ◄──┘  ────────►  Pages /walter/
                                       push, manual, every 3 h (weather)
```

## Quick start

Needs Docker (with Compose v2.24+), Node 24, the project venv (below) and [just](https://just.systems).

```bash
just export-static     # build database -> data/processed/static (add --personal for my hikes and travel times)
just weather           # the current forecast, for local use
just dev               # the app on http://localhost:5173/walter/ with hot reload
just publish-data      # upload the bundle as a GitHub Release; commit data/release.txt and push to deploy
just test              # vitest + pytest
just                   # list all tasks
```

Details: [app/README.md](app/README.md).

## Data pipeline

Scripts that turn the raw exports into GeoJSON or load them into PostGIS. Run them from the repo root with the
project venv: `python3 -m venv .venv && .venv/bin/python -m pip install -r data/requirements.txt`.

| Script | Input | Output |
|---|---|---|
| `data/ingest/detect_hikes.py` | Timeline on-device export, `data/raw/Timeline_full.json` | `data/processed/walks.geojson`: merged walks with stats and a `kind` (hike / long_walk / walk) |
| `data/ingest/load_hikes.py` (`just load-hikes`) | `data/processed/walks.geojson` | PostGIS table `my_hike` (the hikes, for the "My hikes" layer of the local personal bundle) |
| `data/ingest/swisstopo_tours.py` | swisstopo app GPX exports, `data/raw/swisstopo/` | `data/processed/swisstopo_tours.geojson` |
| `data/preprocessing/schweizmobil_routes.py` | `data/ref/wanderland_2056.gpkg` (geo.admin STAC, `ch.astra.wanderland`) | `data/processed/schweizmobil_routes.geojson` |
| `data/preprocessing/load_schweizmobil.py` (`just load-schweizmobil`) | `data/ref/wanderland_2056.gpkg` | PostGIS tables `sm_route`, `sm_stage`, `sm_stage_profile` |
| `data/preprocessing/download_tlm_strassen.py` (`just download-tlm`) | geo.admin STAC, `ch.swisstopo.swisstlm3d` (shapefile zip) | `data/ref/swisstlm3d/swissTLM3D_TLM_STRASSE.*`, only the roads and paths layer |
| `data/preprocessing/load_trails.py` (`just load-trails`) | `data/ref/swisstlm3d/swissTLM3D_TLM_STRASSE.shp` | PostGIS tables `trail_vertex`, `trail_edge`: the hiking trails as a routing graph, for drawing planned hikes |
| `data/preprocessing/trim_gtfs.py` (`just otp-build`) | Swiss GTFS feed, `data/ref/otp/gtfs.zip` | `data/ref/otp/graph/gtfs.zip`, trimmed to the reference weekend, and the OTP graph |
| `data/preprocessing/travel_times.py` (`just travel-times`) | stages in PostGIS, start station from `config.local.json`, OTP (`just otp`) | PostGIS table `sm_stage_travel` (personal: for the local personal bundle) |
| `data/export/export_static.py` (`just export-static`) | the PostGIS tables | `data/processed/static/`: the site's data bundle (stage list and details, routes, lifts, `stages.pmtiles`, trail graph tiles); `--personal` also `data/processed/personal/` |
| `data/weather/digest.py` (`just weather`; Actions every 3 h) | MeteoSwiss local forecasts (data.geo.admin.ch) | `weather.json`: every forecast point, 9 days |
| `data/db/export_planned.py` | the old `planned_hike` table | a file to import in the app's Settings (one-off, see app/README.md) |
| `app/prototype/build_hikes_map.py` | the three files above | `data/processed/hikes_map.html`, a standalone Leaflet map |

To get the Timeline export: on Android, *Settings → Location → Location services → Timeline → Export
Timeline data*; on iOS, *Google Maps → Settings → Personal content → Export Timeline data*.

## Configuration

For the local data scripts only (the travel times of the personal bundle): copy `config.example.json` to
`config.local.json` (git-ignored) and set the station trips start and end at (`travel.from_station`), plus
when you usually travel. `config.py` loads it. The app itself asks for the start station in its settings and
keeps it in the browser.

## Repo layout

```
app/            web app: frontend/ (React, the static site), infra/ (compose: build database, OTP), prototype/
data/db/        build database schema (Alembic)
data/export/    the site's data bundle
data/weather/   the forecast digest the deploy workflow runs
data/ingest/    import personal data (Timeline, GPX)
data/preprocessing/  prepare public Swiss data
data/raw/       personal exports       ┐
data/ref/       downloaded open data   ├ git-ignored
data/processed/ generated output       ┘
```

## Privacy

Timeline data contains home, work and every place visited. It stays on this machine: `data/raw/`,
`data/ref/`, `data/processed/`, `data/samples/` and `config.local.json` are git-ignored, and the generated
maps (for example `hikes_map.html`) contain personal locations, so don't publish them.

The site and its data Release hold public Swiss data only. The personal bundle (`data/processed/personal/`:
my hikes, travel times from my station) is built and served only on this machine by `just dev`; the deploy
workflow never sees it and fails if a `personal/` folder ends up in the site. A visitor's planned hikes and
start station stay in their browser; only the station name and stop ids go to transport.opendata.ch.

## Data and licences

- MeteoSwiss local forecasts: open data, source "MeteoSwiss".
- Wikimedia Commons photos: each with its own licence and author, shown with the photo.
- swisstopo base maps, swissTLM3D and swissALTI3D: open government data, attribution "© swisstopo".
- SchweizMobil routes (`ch.astra.wanderland`) via geo.admin.ch: open use, source must be given,
  attribution "© FEDRO / SchweizMobil".
