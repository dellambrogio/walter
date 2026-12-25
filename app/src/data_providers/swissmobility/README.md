# SchweizMobil

The signposted hiking routes of Wanderland Schweiz (national, regional and local) and their stages:
names, distances, times, ratings, elevation profiles. Also the snowshoe and winter hiking trails
(SchweizMobil's and the cantons'), each as a route with one stage (levels `snowshoe` and `winter`, ids
`S…` / `W…`); a cantonal trail has no number to show and no schweizmobil.ch page (`number`, `url` null).

**Source:** SchweizMobil via geo.admin.ch, loaded at build time (`data/preprocessing/load_schweizmobil.py`,
`load_winter.py`) and exported by `data/export/export_static.py`, into the same bundle files. Nothing is asked from SchweizMobil at runtime here (the winter trails' status is, in
[`../schweizmobil/`](../schweizmobil/README.md)), and its photos are not used
(they are copyrighted, view-only on their site).

## Files

- `types.ts`: what comes out
  - `StageSummary`: one stage in the list and on the map (km, time, ascent, ratings, bbox, canton)
  - `StageDetail`: one stage in full (profile, both ends, previous and next stage, link to schweizmobil.ch)
  - `RouteDetail`: a route with its stages in order
  - `Level` (national, regional, local, accessible, snowshoe, winter hiking), `Grade` (easy, medium,
    difficult; for winter trails from their fitness and snowshoe grades)
  - `StageRow`, `StageFile`: `stages.json` and `stages/<id>.json` as stored in the bundle
- `api.ts`: `fetchStages`, `fetchStage`, `fetchRoute`, `STAGE_TILES`; `stageRows` for the forecast;
  `fetchWinterNumbers` for the route numbers on the map (a winter trail's number isn't its route nr)
- `../tileFile.ts`: `TileFileSource`, how the map reads parts of `stages.pmtiles`: a failed part is asked again, and a
  deploy's new ETag on the same file isn't taken for a new file

## Files in the bundle

| File | Type | Content |
|---|---|---|
| `stages.json` | `StageRow[]` | every stage, plus its trail ends, nearest forecast point and canton (`data/export/cantons.py`, swissBOUNDARIES3D) |
| `stages/<id>.json` | `StageFile` | one stage in full |
| `routes.json` | `Record<nr, RouteDetail>` | every route |
| `stages.pmtiles` | vector tiles | the stage lines for the map |

`StageSummary.station_km` and the `travel_*` fields aren't in the files: `api.ts` adds them from the chosen
start station and the personal travel times.
