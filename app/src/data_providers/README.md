# Data providers

Where Walter's data comes from. Each folder is one source and has a `types.ts` that says exactly what data
comes out of it. The UI never talks to a provider directly: it calls `api.ts`, which combines the providers
(a stage with its forecast, its photos, its connections) and re-exports all their types.

| Folder | Source | What comes out | How it gets here |
|---|---|---|---|
| [`swissmobility/`](swissmobility/README.md) | SchweizMobil (Wanderland Schweiz) | routes, stages, stage tiles | prepared at build time into the static bundle |
| [`swisstopo/`](swisstopo/README.md) | swisstopo (swissTLM3D) | coordinates, trail routing, lifts | trails and lifts in the static bundle; routing runs in the browser |
| [`sbb/`](sbb/README.md) | Swiss public transport timetable | stops, live connections | asked live from transport.opendata.ch |
| [`meteoswiss/`](meteoswiss/README.md) | MeteoSwiss local forecast | 9-day forecast per stage or hike | `weather.json`, refreshed every 3 h by GitHub Actions |
| [`wikimedia/`](wikimedia/README.md) | Wikimedia Commons | openly licensed photos near a stage | asked live, cached 30 days in the browser |

The base map tiles (swisstopo WMTS) are not here: the map loads them itself, see `../basemap/`.
The visitor's own data (settings, planned hikes, photo cache) is in `../storage/`.

## The static bundle

The build (`data/export/export_static.py`) writes the bundle the site serves under `<base>/data/`:
`stages.json`, `stages/<id>.json`, `routes.json`, `stages.pmtiles`, `lifts.geojson`, `trails/`. The deploy
workflow adds `weather.json`. A local build can add a personal bundle (`personal/hikes.geojson`,
`personal/travel.json`), which is never deployed. `swissmobility/data.ts` loads all of these files.
