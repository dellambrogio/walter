# Walter app

A static site (React + MapLibre) with no server of its own, deployed to GitHub Pages at
https://dellambrogio.github.io/walter/ by `.github/workflows/deploy.yml`. Tasks are in the repo-root
`justfile`; run `just` to list them.

## How it works

| Part | Where it comes from | Code |
|---|---|---|
| Stage list, stage details, routes, lifts | static JSON in the data bundle | `src/data_providers/swissmobility/api.ts`, `bundle.ts` |
| Stage lines on the map | `stages.pmtiles` in the bundle, read in parts (HTTP range requests) | `MapView.tsx` |
| Drawing a hike on the trails | trail graph tiles in the bundle (5 km cells), A* in a Web Worker | `src/data_providers/swisstopo/router/` |
| Weather per stage, per drawn hike, map symbols | MeteoSwiss's open data, fetched by the browser, cached 3 hours | `data_providers/meteoswiss/` |
| Public transport connections | transport.opendata.ch, asked by the browser | `transport.ts` |
| Photos along a stage | Switzerland Tourism (in the bundle, `myswitzerland.json`), then Wikimedia Commons, asked by the browser, cached 30 days | `StagePhotos.tsx`, `data_providers/myswitzerland/`, `data_providers/wikimedia/` |
| Start station, My Hikes | the visitor's browser (localStorage, IndexedDB), export/import as a file | `store.ts`, `myHikes.ts`, `SettingsDialog.tsx` |
| Deep links | the URL hash: stage, whole route, filters, map view, layers (`#stage=5.05&route=5&km=5-15&map=11/47.26/7.62&base=light&ov=trails,lifts&3d=1`); the Share button in the route panel sends it | `App.tsx`, `deeplink.ts`, `filters.ts` |
| Travel times from my station | the local personal bundle only (see below) | `swissmobility/api.ts` (`personal/`) |

The data bundle is built on this machine from the build database (`just export-static`, see
`data/export/export_static.py`) and published as a GitHub Release (`just publish-data`, which writes the tag
to `data/release.txt`). The workflow downloads the Release named there, builds the app and deploys. It
runs on every push to `main` and by hand.

## Local development

```bash
just export-static              # bundle -> data/processed/static (starts the build database)
just export-static --personal   # also data/processed/personal: my hikes and travel times (personal)
just dev                        # http://localhost:5173/walter/, hot reload
```

`just dev` serves `data/processed/static` as `/walter/data/`, and
the personal bundle as `/walter/data/personal/`. With the personal bundle the app shows
the travel-time filters; without it (as on the site) they are hidden. (`hikes.geojson` is still exported but
the app no longer shows it.)

**Build database:** PostGIS in docker compose (`just db-up`), only for the data scripts and the export.
Tables in `data/db/schema.sql`, created by `just db-up`; no migrations: to change a table, edit the file,
`just nuke`, and reload the data.

**Public transport travel times** (personal, one-off, see `data/infra/otp/README.md`): `just otp-build` (once per
timetable), `just otp`, `just travel-times`, then `just otp-stop` (OTP holds ~6 GB of RAM).

## Checks

```bash
just test        # vitest (app) and pytest (data scripts)
just lint        # ruff, tsc, oxlint
just typecheck   # pyrefly for the data scripts
```

The router is compared with what pgRouting answered for 20 sample routes (`router/pgrouting-samples.json`):
the test runs when the local bundle exists and is skipped otherwise (as in the workflow).

All Python is fully annotated (ruff `ANN` enforces it) and checked by pyrefly with the repo-root
`pyrefly.toml`.

**Personal data:** the stage tiles come from an explicit allow-list (`data/export/martin.yaml`, currently
`sm_stage`; a test fails if anything else is added). The personal bundle lives in the git-ignored
`data/processed/personal/`, is never part of the Release, and the workflow fails if a `personal/` folder ends
up in the built site.
