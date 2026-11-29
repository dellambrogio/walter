# Walter app

A static site (React + MapLibre, `frontend/`) with no server of its own, deployed to GitHub Pages at
https://dellambrogio.github.io/walter/ by `.github/workflows/deploy.yml`. Tasks are in the repo-root
`justfile`; run `just` to list them.

## How it works

| Part | Where it comes from | Code |
|---|---|---|
| Stage list, stage details, routes, lifts | static JSON in the data bundle | `frontend/src/api.ts`, `data.ts` |
| Stage lines on the map | `stages.pmtiles` in the bundle, read in parts (HTTP range requests) | `MapView.tsx` |
| Drawing a hike on the trails | trail graph tiles in the bundle (5 km cells), A* in a Web Worker | `frontend/src/router/` |
| Weather per stage, per drawn hike, map symbols | `weather.json`, written by the workflow every 3 hours | `weather.ts`, `data/weather/digest.py` |
| Public transport connections | transport.opendata.ch, asked by the browser | `transport.ts` |
| Photos along a stage | Wikimedia Commons, asked by the browser, cached 30 days | `photos.ts` |
| Start station, planned hikes | the visitor's browser (localStorage, IndexedDB), export/import as a file | `store.ts`, `SettingsDialog.tsx` |
| My hikes, travel times from my station | the local personal bundle only (see below) | `api.ts` (`personal/`) |

The data bundle is built on this machine from the build database (`just export-static`, see
`data/export/export_static.py`) and published as a GitHub Release (`just publish-data`, which writes the tag
to `data/release.txt`). The workflow downloads the Release named there, builds the app, adds the current
weather and deploys. It runs on every push to `main`, by hand, and every 3 hours; a monthly job keeps GitHub
from switching the schedule off after 60 days without activity. If MeteoSwiss can't be reached, the site
keeps the forecast it was serving.

## Local development

```bash
just export-static              # bundle -> data/processed/static (starts the build database)
just export-static --personal   # also data/processed/personal: my hikes and travel times (personal)
just weather                    # data/processed/weather.json
just dev                        # http://localhost:5173/walter/, hot reload
```

`just dev` serves `data/processed/static` as `/walter/data/`, the forecast as `/walter/data/weather.json`, and
the personal bundle as `/walter/data/personal/`. With the personal bundle the app shows the "My hikes" layer
and the travel-time filters; without it (as on the site) they are hidden.

**Build database:** PostGIS in docker compose (`just db-up`), only for the data scripts and the export.
Schema in `data/db` (Alembic): `just migration "add stages"` to autogenerate, `just migrate` to apply.

**Public transport travel times** (personal, one-off, see `infra/otp/README.md`): `just otp-build` (once per
timetable), `just otp`, `just travel-times`, then `just otp-stop` (OTP holds ~6 GB of RAM).

**Moving from the API version:** planned hikes used to be stored by the API in the `planned_hike` table.
`.venv/bin/python data/db/export_planned.py` writes them to `data/processed/personal/planned-hikes.json`;
import that file in the app (⚙ Settings, Planned hikes, Import). Migration 0009 then drops the table; it
refuses while the table still has rows, unless run with `WALTER_DROP_PLANNED=1`. Rebuild the database image
(`docker compose -f app/infra/docker-compose.yml build db`) only after that: it no longer includes pgRouting.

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
