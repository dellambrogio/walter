# SchweizMobil

The signposted hiking routes of Wanderland Schweiz (national, regional and local) and their stages:
names, distances, times, ratings, elevation profiles.

**Source:** SchweizMobil, loaded at build time (`data/preprocessing/load_schweizmobil.py`) and exported by
`data/export/export_static.py`. Nothing is asked from SchweizMobil at runtime, and its photos are not used
(they are copyrighted, view-only on their site).

## Files

- `types.ts`: what comes out
  - `StageSummary`: one stage in the list and on the map (km, time, ascent, ratings, bbox)
  - `StageDetail`: one stage in full (profile, both ends, previous and next stage, link to schweizmobil.ch)
  - `RouteDetail`: a route with its stages in order
  - `Level` (national, regional, local, barrier-free), `Grade` (easy, medium, difficult)
  - `StageRow`, `StageFile`: `stages.json` and `stages/<id>.json` as stored in the bundle
- `data.ts`: loads JSON files from the static bundle (each file once per page load). The other providers
  use it too, for their parts of the bundle.

## Files in the bundle

| File | Type | Content |
|---|---|---|
| `stages.json` | `StageRow[]` | every stage, plus its trail ends and nearest forecast point |
| `stages/<id>.json` | `StageFile` | one stage in full |
| `routes.json` | `Record<nr, RouteDetail>` | every route |
| `stages.pmtiles` | vector tiles | the stage lines for the map |

`StageSummary.station_km` and the `travel_*` fields aren't in the files: `api.ts` adds them from the chosen
start station and the personal travel times.
