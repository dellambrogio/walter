# Walter

Find and plan day hikes in Switzerland on swisstopo maps: every SchweizMobil hiking stage, filtered by
distance, time, ascent and difficulty, with the weather and the train connections for the day you pick.

**Live: https://dellambrogio.github.io/walter/**

![Walter: search, pick a hike, see it in 3D, the trail closures, draw and save your own hike](assets/walter.gif)

[Video (MP4)](assets/walter.mp4)

![Walter in 3D: Via Alpina stage 11, Grindelwald → Wengen → Lauterbrunnen, below the Eiger, Mönch and Jungfrau, with the elevation profile and the weather](assets/screenshot-3d.jpg)

## What it does

- **Search and filter** (top left): hikes and places, with filter chips for distance, time, ascent, fitness,
  technique, and the distance and journey from your start station, and Favourites; the results list opens below the
  search.
- **A hike's details** (right): stats, elevation profile, the MeteoSwiss forecast for the coming days, the
  connections there and back on the hiking day, and a plan of the whole day. Its star makes it a favourite (kept in
  the browser): a ★ in the results, a gold outline on the map, and the Favourites chip shows only those.
- **The dock** (bottom): the hiking day (calendar), base map, SchweizMobil routes by level (also the snowshoe
  and winter hiking trails, off by default), hiking trails (with the closures and detours, slopes over 30° and
  wildlife areas), My Hikes, services (weather, fog, snow depth, public transport, lifts, car sharing, webcams, SAC huts),
  places along the way, settings and map credits. On a computer, drag the line before the settings to resize it.
- **My Hikes**: draw your own hike on the hiking trails, with the same details as a stage; save it in the
  browser, edit it with its pencil, share it as a link.
- **Look at** (in the dock's App menu): click where you'd stand and what you look at; the map turns to eye level there,
  with the names of the peaks you can see from it (OpenStreetMap peaks up to 150 km, hidden ones left out).
- **Fog** (in Services): the sea of fog for the hiking day at 10:00 (MeteoSwiss's ICON-CH1 model, today and
  tomorrow; ICON-CH2's, ~2 km, for the 3 days after): pale blue-grey up to the fog top in 2D, overcast areas grey; in 3D a white surface the summits rise out
  of; a note gives the Plateau's fog top.
- **Snow depth** (in Services): the snow measured at MeteoSwiss's stations (manual ones at 07:00, automatic ones every
  10 minutes), a dot per station coloured by the depth, the cm on it, over the weather symbols; under them the snow
  depth of MeteoSwiss's ICON-CH1 model for the hiking day (today and tomorrow; ICON-CH2's for the 3 days after), a
  wash of the same colours.
- **2D / 3D** and zoom (bottom right).

## How it runs

A static site with no server of its own, on GitHub Pages. Everything runs in the browser: the hike list and
filters, the weather per stage. Connections (transport.opendata.ch), the trip's line (Open Journey Planner on
opentransportdata.swiss) and photos (Wikimedia Commons) are asked by the browser. The start station stays in the visitor's browser.

```
your machine                         GitHub                                browser
data scripts + PostGIS  ─ export ─►  Release (data bundle)  ─┐
                                     Actions: deploy.yml  ◄──┘  ────────►  Pages /walter/
                                       push to main                         ◄── MeteoSwiss (weather)
```

It started as a personal hiking map from a Google Maps Timeline history; that part (finding the hikes in it,
the "My hikes" layer) stays local and never goes on the site.

## Quick start

Needs Docker (with Compose v2.24+), Node 24, the project venv (below) and [just](https://just.systems).

```bash
just export-static     # build database -> data/processed/static (add --personal for my hikes and travel times)
just dev               # the app on http://localhost:5173/walter/ with hot reload
just fog               # MeteoSwiss's newest ICON-CH1 and ICON-CH2 runs -> the sea of fog in the bundle (data/processed/static/fog)
just snow              # and the snow depth (data/processed/static/snow)
just publish-data      # upload the bundle as a GitHub Release (writes data/release.txt; commit it)
just deploy            # merge the branch into main, push, and follow the Pages deploy
just test              # vitest + pytest
just                   # list all tasks
```

Details: [app/README.md](app/README.md).

**Versions.** The app's version is `version` in `app/package.json` (shown in About, with the commit and build
date). Bump it for a release worth noting, and always with a store migration: each browser keeps the newest
version it ran (`walter.version`), and at start runs the migrations in `app/src/storage/migrations/` that are newer (its README says how to add one)
(none on a first visit). Migrations must be safe to run twice. What's new in each version is in [doc/RELEASE_NOTES.md](doc/RELEASE_NOTES.md):
add to its Unreleased section as you go, and give it the version and date when you bump it.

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
| `data/preprocessing/load_winter.py` (`just load-winter`) | `data/ref/{schneeschuhwanderwege,winterwanderwege}_2056.gpkg` (geo.admin STAC, `ch.astra.schneeschuhwanderwege`, `ch.astra.winterwanderwege`; downloaded when missing) | the same tables: each snowshoe or winter hiking trail as a route with one stage |
| `data/preprocessing/download_tlm_strassen.py` (`just download-tlm`) | geo.admin STAC, `ch.swisstopo.swisstlm3d` (shapefile zip) | `data/ref/swisstlm3d/swissTLM3D_TLM_STRASSE.*`, only the roads and paths layer |
| `data/preprocessing/load_trails.py` (`just load-trails`) | `data/ref/swisstlm3d/swissTLM3D_TLM_STRASSE.shp` | PostGIS tables `trail_vertex`, `trail_edge`: the hiking trails and the other paths and roads one may walk (`kind`) as a routing graph, for drawing hikes (My Hikes) |
| `data/preprocessing/trim_gtfs.py` (`just otp-build`) | Swiss GTFS feed, `data/ref/otp/gtfs.zip` | `data/ref/otp/graph/gtfs.zip`, trimmed to the reference weekend, and the OTP graph |
| `data/preprocessing/travel_times.py` (`just travel-times`) | stages in PostGIS, start station from `config.local.json`, OTP (`just otp`) | PostGIS table `sm_stage_travel` (personal: for the local personal bundle) |
| `data/export/export_static.py` (`just export-static`) | the PostGIS tables | `data/processed/static/`: the site's data bundle (stage list and details, routes, lifts, `stages.pmtiles`, trail graph tiles); `--personal` also `data/processed/personal/` |
| `data/export/myswitzerland.py` (run by `export_static.py`) | Switzerland Tourism open data API (`opendata.myswitzerland.io`), needs an API key (see Configuration) | `data/processed/static/myswitzerland.json`: stage descriptions and credited photos |
| `data/weather/fog.py` (`just fog`) | MeteoSwiss ICON-CH1-EPS, then ICON-CH2-EPS for days 3-5 (data.geo.admin.ch STAC, GRIB2; their grids cached in `data/raw/icon/`) | `data/processed/static/fog/`: the sea of fog for 5 days (one PNG per hour, `index.json`); kept by `just export-static`; made afresh by the Deploy workflow on every deploy and 4 times a day |
| `data/weather/snow.py` (`just snow`) | MeteoSwiss ICON-CH1-EPS and ICON-CH2-EPS, snow depth (as `fog.py`, whose download code it uses) | `data/processed/static/snow/`: the model's snow depth for 5 days (one PNG per day, `index.json`); kept by `just export-static`; made afresh by the Deploy workflow on every deploy and 4 times a day |
| `data/webcam/crawl.py` (`just webcams`) | webcam links from OpenStreetMap (the local Switzerland extract), SchweizMobil's routes (its map's API), the websites of the bundle's lifts, huts, viewpoints, hotels, guest houses and campsites, `data/webcam/manual.csv` if there is one | `data/processed/webcam/`: `links.jsonl`, `webcams.geojson` (one camera each, with its verdict: a live image, a viewer, stale, dead…) and `report.md`; not in the bundle yet (see `data/webcam/README.md`) |
| `data/weather/digest.py` (not used now) | MeteoSwiss local forecasts (data.geo.admin.ch) | `weather.json`: kept for a possible scheduled Action later; the browser reads MeteoSwiss itself |
| `experimental/prototype/build_hikes_map.py` | the three files above | `data/processed/hikes_map.html`, a standalone Leaflet map |

To get the Timeline export: on Android, *Settings → Location → Location services → Timeline → Export
Timeline data*; on iOS, *Google Maps → Settings → Personal content → Export Timeline data*.

## Configuration

For the local data scripts only (the travel times of the personal bundle): copy `config.example.json` to
`config.local.json` (git-ignored) and set the station trips start and end at (`travel.from_station`), plus
when you usually travel. `config.py` loads it. The app itself asks for the start station in its settings and
keeps it in the browser.

Stage descriptions and photos from Switzerland Tourism need a free API key: sign up at
https://developer.myswitzerland.io/sign-up/ (the key comes by email), then put it in
`.secrets/developer.myswitzerland.io` (git-ignored) or `MYSWITZERLAND_API_KEY`. The key is used only at
build time and never goes into the bundle (the terms forbid passing it on). Without it, `just export-static`
skips `myswitzerland.json` and the app shows no descriptions.

The line of the picked public transport trip on the map (along the rails and roads, not straight lines between
stops) needs a free key for Open Journey Planner 2.0 (`api.opentransportdata.swiss/ojp20`). To get one, register at
https://api-manager.opentransportdata.swiss, create an application subscribed to the OJP 2.0 API and copy
its token (not the hash) into `.secrets/opentransportdata.swiss` (git-ignored) or `OJP_API_KEY`; for the site,
add it as the repository secret `OJP_API_KEY`. `vite.config.ts` puts it into the build. Requests send it as
`Authorization: Bearer <key>`. Unlike the MySwitzerland key, the browser calls the API with it, so it is in the
public bundle. Without it the app works the same, just without the line.

The street-level photos in a stage's Photos (Mapillary) need a free client token: sign in at
https://www.mapillary.com/dashboard/developers, register an application with Read access (the callback URL isn't
used), click **View** in its **Client token** column and copy that Access Token (it starts with `MLY|`) into
`.secrets/mapillary.access.token` (git-ignored) or `MAPILLARY_TOKEN`; for the site, add it as the repository secret
`MAPILLARY_TOKEN`. Not the Client secret: it looks the same and works for Mapillary's map tiles, but its photo
searches come back empty. Like the OJP key, the browser calls the API with it, so it is in the public bundle (a
client token can only read public photos). Without it the app works the same, just without those photos.

### Secrets

| Key | Local file (git-ignored) | Environment | GitHub repository secret | Used | Public? |
|---|---|---|---|---|---|
| MySwitzerland | `.secrets/developer.myswitzerland.io` | `MYSWITZERLAND_API_KEY` | none (the data is built locally) | `just export-static` | no |
| Open Journey Planner | `.secrets/opentransportdata.swiss` | `OJP_API_KEY` | `OJP_API_KEY` | `vite build` / `just dev` | yes, in the site's JavaScript |
| Mapillary | `.secrets/mapillary.access.token` | `MAPILLARY_TOKEN` | `MAPILLARY_TOKEN` | `vite build` / `just dev` | yes, in the site's JavaScript |

The environment variable wins over the file. The deploy workflow (`.github/workflows/deploy.yml`) passes the
repository secrets `OJP_API_KEY` and `MAPILLARY_TOKEN` to the build. To set it, or to replace it after a new key (a key that leaked
or was revoked on api-manager.opentransportdata.swiss), from the local file:

```bash
tr -d ' \n\r' < .secrets/opentransportdata.swiss | gh secret set OJP_API_KEY
gh workflow run deploy.yml   # rebuild the site with it
```

The OJP key is public by design: the browser sends it with every trip request, so anyone can read it from the
site. It's a free key for open data, limited by the API's quotas; if it gets misused, revoke it and set a new
one as above. Without the secret the site still deploys, just without the trip line.

## Repo layout

```
app/            web app: the static site (React)
experimental/   prototype/ (standalone Leaflet map)
data/infra/     docker compose for the local build database (PostGIS) and OpenTripPlanner
data/db/        build database schema (schema.sql)
data/export/    the site's data bundle
data/weather/   the fog, the snow depth and the wind from MeteoSwiss's ICON-CH1 and ICON-CH2 models (just fog, snow, wind); a forecast digest (not used now)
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
workflow never sees it and fails if a `personal/` folder ends up in the site. A visitor's My Hikes and
start station stay in their browser; only the station name and stop ids go to transport.opendata.ch.

## Data and licences

- MeteoSwiss local forecasts: open data, source "MeteoSwiss".
- Wikimedia Commons photos: each with its own licence and author, shown with the photo.
- Stage descriptions from SchweizMobil via Switzerland Tourism's open data
  ([terms](https://developer.myswitzerland.io/terms-and-conditions/)): CC BY-SA 4.0, credited to SchweizMobil
  with a link to the stage. Their photos keep their own copyright: only those with a copyright holder are shown,
  credited; photos without copyright information are left out, as the terms require.
- swisstopo base maps, swissTLM3D and swissALTI3D: open government data, attribution "© swisstopo".
- SchweizMobil routes (`ch.astra.wanderland`) and the snowshoe and winter hiking trails
  (`ch.astra.schneeschuhwanderwege`, `ch.astra.winterwanderwege`, SchweizMobil's and the cantons') via
  geo.admin.ch: open use, source must be given, attribution "© FEDRO / SchweizMobil".
