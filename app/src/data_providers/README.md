# Data providers in the code

How the app gets its data. Which services there are, what comes from each, their licences and their keys are in
[`doc/data-providers.md`](../../../doc/data-providers.md).

## A provider's folder

One folder per service the app talks to, even when two serve the same kind of data. Each has:

- `api.ts`: the functions the UI calls (`fetchStages`, `fetchWeather`, `fetchLineConnections`…), and the provider's types
  re-exported. The UI imports it directly
- `types.ts`: exactly what data comes out
- `README.md`: the source, its limits and its licence

Some providers build on others: the forecast and the photos need the stage (`swissmobility/`), the connections need the
stage and the start station (`../storage/`). A provider that needs another's types imports them from that folder.

## Adding one

1. Make its folder, with the three files above.
2. Add its row and its licence to [`doc/data-providers.md`](../../../doc/data-providers.md).
3. Add its credit to the map layer's `attribution`, with its provider to ☰ Walter → Data (`../ui/dialogs/DataDialog.tsx`) and, if its data goes in
   the bundle, to `ATTRIBUTION` in `data/export/export_static.py`.

## Shared helpers

Both show in the loading indicator:

- `bundle.ts` loads the static bundle's files, each JSON file once per page load, and asks again when the server or the
  connection fails for a moment.
- `json.ts` (`askJson`) asks a live service for JSON. Anything else fetched goes through `track()`
  (`../ui/shared/loading.ts`).

## The static bundle

The files the site serves under `<base>/data/`, built in `data/processed/static/`:

| Files | Made by |
|---|---|
| `stages.json`, `stages/`, `stages.pmtiles`, `routes.json`, `lifts.geojson`, `trail_lines.pmtiles`, `trails/`, `streets/`, `stops.json`, `sac_huts.geojson`, `peaks.json`, `places/`, `sports/`, `winter_trails.json`, `winter_trails/`, `xc_centres.json`, `xc_routes.json`, `myswitzerland.json` | `just export-static` |
| `fog/`, `snow/`, `wind/`, `clouds/` | `just weather`, and afresh by every deploy |
| `webcams.geojson` | `just webcams`, by hand |

`just export-static --personal` also makes a personal bundle (`hikes.geojson`, `travel.json`) in
`data/processed/personal/`. It is served only locally and never deployed.
