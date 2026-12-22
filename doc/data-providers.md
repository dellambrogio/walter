# Data providers

Where Walter's data comes from. Each service has a folder in [`app/src/data_providers/`](../app/src/data_providers/),
with its details in the folder's own README. The rules for adding one are in
[`.claude/CLAUDE.md`](../.claude/CLAUDE.md).

There are two ways for data to reach the browser:

- **Live**: the browser asks the service itself; Walter has no server of its own.
- **Bundle**: prepared beforehand into the [static bundle](#the-static-bundle), served with the site.

## Hikes, trails and places

| Provider | Source | What Walter gets | How |
|---|---|---|---|
| [swissmobility](../app/src/data_providers/swissmobility/README.md) | SchweizMobil's open data on geo.admin.ch | hiking routes and stages, snowshoe and winter hiking trails | bundle |
| [schweizmobil](../app/src/data_providers/schweizmobil/README.md) | schweizmobil.ch's own API (WISPO, the Swiss snow report) | whether a snowshoe or winter hiking trail is open today, and a link to its snow report | live |
| [swisstopo](../app/src/data_providers/swisstopo/README.md) | swisstopo (swissTLM3D) | the trails and streets for drawing a hike, lifts, coordinate conversion | bundle; routing runs in the browser |
| [geoadmin](../app/src/data_providers/geoadmin/README.md) | geo.admin.ch, the federal geoportal's API | trail closures and detours at a clicked point, places by name for the search | live |
| [openstreetmap](../app/src/data_providers/openstreetmap/README.md) | OpenStreetMap (Overpass API) | SAC huts, places along the way, peaks, ski trails and sledge runs, lift websites | bundle |
| [myswitzerland](../app/src/data_providers/myswitzerland/README.md) | Switzerland Tourism's open data | stage descriptions and photos, cross-country centres and routes | bundle; [key](#keys) |

## Getting there

| Provider | Source | What Walter gets | How |
|---|---|---|---|
| [bav](../app/src/data_providers/bav/README.md) | Federal Office of Transport (BAV) | every public transport stop and what serves it | bundle |
| [sbb](../app/src/data_providers/sbb/README.md) | transport.opendata.ch, the Swiss timetable | the stops near a hike, connections there and back | live, cached 5 minutes |
| [opentransportdata](../app/src/data_providers/opentransportdata/README.md) | Open Journey Planner on opentransportdata.swiss | the line on the map of a picked connection | live; [key](#keys) |
| [sharedmobility](../app/src/data_providers/sharedmobility/README.md) | sharedmobility.ch (Federal Office of Energy) | Mobility car sharing stations | live, cached a day |

## Weather and safety

| Provider | Source | What Walter gets | How |
|---|---|---|---|
| [meteoswiss](../app/src/data_providers/meteoswiss/README.md) | MeteoSwiss's local forecast | the forecast for a hike, up to 9 days | live, cached 3 hours |
| | MeteoSwiss's weather cameras | webcams | live, cached a day |
| | MeteoSwiss's snow measurements | snow depth at the stations | live, cached 30 minutes |
| | MeteoSwiss's ICON-CH1 and ICON-CH2 models | fog, snow depth, wind, clouds with rain, snow and storms | bundle, refreshed by the deploy |
| [slf](../app/src/data_providers/slf/README.md) | the SLF's avalanche bulletin | today's danger level and avalanche problems per region | live |

## Photos and webcams

| Provider | Source | What Walter gets | How |
|---|---|---|---|
| [wikimedia](../app/src/data_providers/wikimedia/README.md) | Wikimedia Commons | openly licensed photos near a stage or place | live, cached 30 days |
| [mapillary](../app/src/data_providers/mapillary/README.md) | Mapillary (Meta) | street-level photos looking along the trail | live, cached 7 days; [key](#keys) |
| [webcams](../app/src/data_providers/webcams/README.md) | our own [crawl](../data/webcam/README.md) of hotels', huts', lifts' and tourist offices' sites | webcams beyond MeteoSwiss's | bundle; images load from each camera's site |

## Not a provider

- **Base maps** (swisstopo): the map loads its tiles itself, see [`app/src/basemap/`](../app/src/basemap/).
- **The visitor's own data** (start station, My Hikes, favourites): kept in their browser, see
  [`app/src/storage/`](../app/src/storage/).

## Keys

Three providers need a free key: `myswitzerland` when the bundle is built, `opentransportdata` and `mapillary` when the
site is. How to get each one and where it goes is in the [README](../README.md#secrets).

## The static bundle

The files the site serves under `<base>/data/`, built in `data/processed/static/`:

| Files | Made by |
|---|---|
| `stages.json`, `stages/`, `stages.pmtiles`, `routes.json`, `lifts.geojson`, `trails/`, `streets/`, `stops.json`, `sac_huts.geojson`, `peaks.json`, `places/`, `sports/`, `winter_trails.json`, `winter_trails/`, `xc_centres.json`, `xc_routes.json`, `myswitzerland.json` | `just export-static` |
| `fog/`, `snow/`, `wind/`, `clouds/` | `just weather`, and afresh by every deploy |
| `webcams.geojson` | `just webcams`, by hand |

`just export-static --personal` also makes a personal bundle (`hikes.geojson`, `travel.json`) in
`data/processed/personal/`. It is served only locally and never deployed.

## In the code

Each provider's folder has:

- `api.ts`: the functions the UI calls, and the provider's types re-exported
- `types.ts`: exactly what data comes out
- `README.md`: the source, its limits and its licence

Two helpers are shared, and both show in the loading indicator:

- `bundle.ts` loads the bundle's files, each JSON file once per page load, and asks again when the server or the
  connection fails for a moment.
- `json.ts` (`askJson`) asks a live service for JSON. Anything else fetched goes through `track()`
  (`app/src/ui/shared/loading.ts`).
