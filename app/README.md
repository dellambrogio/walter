# Walter app, before 1.0

**Kept for reference, no longer online:** https://heywalter.ch/ is now [`web/`](../web/README.md). What follows is as it was. `just dev-app` starts it.

A static site (React + MapLibre) with no server of its own, deployed to GitHub Pages at
https://heywalter.ch/ by `.github/workflows/deploy.yml`. Tasks are in the repo-root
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
| Deep links | the URL hash: stage, whole route, filters, map view, layers (`#stage=5.05&route=5&km=5-15&map=11/47.26/7.62&base=light&ov=trails,lifts&3d=1`); the Share button in the route panel sends it | `app/useLinkHistory.ts`, `deeplink.ts`, `filters.ts` |

The data bundle is built on this machine from the build database (`just export-static`, see
`data/export/export_static.py`) and published as a GitHub Release (`just publish-data`, which writes the tag
to `data/release.txt`). The workflow downloads the Release named there, builds the app and deploys. It
runs on every push to `main` and by hand.

## Local development

```bash
just fetch-data                 # the published bundle -> data/processed/static
just export-static              # or build it there (starts the build database)
just dev                        # http://localhost:5173/, hot reload
```

`just dev` serves `data/processed/static` as `/data/`.

**Build database:** PostGIS in docker compose (`just db-up`), only for the data scripts and the export.
Tables in `data/db/schema.sql`, created by `just db-up`; no migrations: to change a table, edit the file,
`just nuke`, and reload the data.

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
`sm_stage`; a test fails if anything else is added). Personal data (my hikes, my travel times)
is only in `experimental/`, git-ignored, and the app doesn't read it; as a safety net the workflow fails if a
`personal/` folder ends up in the built site.
