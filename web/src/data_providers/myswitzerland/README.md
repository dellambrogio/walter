# MySwitzerland (Switzerland Tourism)

Descriptions and photos of the SchweizMobil stages. SchweizMobil itself points to this API for its Wanderland
data (facets `origin:schweiz-mobil`, `routestypes:hike`). Also SchweizMobil's cross-country routes
(`routestypes:crosscountryskiing`, 162 with their lines), from which the cross-country centres are made.

**Source:** Switzerland Tourism's open data API (`opendata.myswitzerland.io`), asked at build time by
`data/export/myswitzerland.py` (run by `export_static.py`). It needs a free API key: sign up at
https://developer.myswitzerland.io/sign-up/ and put the key in `.secrets/developer.myswitzerland.io`
(git-ignored) or `MYSWITZERLAND_API_KEY`. The key never goes into the bundle: the terms forbid passing it on.
Nothing is asked from the API at runtime; the browser loads the photos from myswitzerland.com.

**Terms** ([terms and conditions](https://developer.myswitzerland.io/terms-and-conditions/)):
- texts: CC BY-SA 4.0, shown with "SchweizMobil" as source and a link to the stage
- photos: each under its own copyright. A photo without copyright information may not be used, so only those
  with a copyright holder are kept (about 1 in 12 stages), with that holder as credit. The site doesn't show them since 1.0

## Types (`types.ts`)

- `StageInfo`: the stage's description (English), its myswitzerland.com page, and its credited photo if any
- `XcRoute`: a SchweizMobil cross-country route: number, name, its schweizmobil.ch and myswitzerland.com pages
- `XcCentre`: a cross-country centre: name, point, ski trails (ids) within 1.5 km, routes, ski rental, services
  within 1 km (`CentreService`), nearest stop and walk, webcam within 5 km, website, operator

## How the centres are made (`data/export/xc_centres.py`)

The routes' start points grouped within 1.5 km; a group is named after an OpenStreetMap cross-country centre
(Langlaufzentrum, Centre nordique, …) within 1.5 km, else "Cross-country skiing at <start place>"; OSM centres away
from every route are centres of their own; a centre with neither ski trails nor routes is dropped. Services, ski
rental and the centres' names come from one Overpass query (cached in `data/raw/osm/xc_centres.json`). A ski trail
is on a route when 60 % of its sample points lie within 300 m of the route's line. The routes' lines are not in the
bundle; the tours' answers are cached in `data/raw/myswitzerland/xc_tours.json`.

## Files

- `api.ts`: `fetchStageInfo`, `fetchXcCentres`, `fetchTrailRoutes`

## In the bundle

| File | Type | Content |
|---|---|---|
| `myswitzerland.json` | `Record<stage id, StageInfo>` | ~625 of 976 stages, ~260 kB (~80 kB gz), loaded when a stage opens |
| `xc_centres.json` | `XcCentre[]` | ~134 centres, ~83 kB, loaded when the centres' layer is on (also with © OpenStreetMap contributors) |
| `xc_routes.json` | `Record<trail id, XcRoute[]>` | ~265 ski trails on a route, ~63 kB, loaded when a ski trail opens |
