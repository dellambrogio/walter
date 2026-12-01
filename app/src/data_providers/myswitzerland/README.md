# MySwitzerland (Switzerland Tourism)

Descriptions and photos of the SchweizMobil stages. SchweizMobil itself points to this API for its Wanderland
data (facets `origin:schweiz-mobil`, `routestypes:hike`).

**Source:** Switzerland Tourism's open data API (`opendata.myswitzerland.io`), asked at build time by
`data/export/myswitzerland.py` (run by `export_static.py`). It needs a free API key: sign up at
https://developer.myswitzerland.io/sign-up/ and put the key in `.secrets/https:/developer.myswitzerland.io`
(git-ignored) or `MYSWITZERLAND_API_KEY`. The key never goes into the bundle: the terms forbid passing it on.
Nothing is asked from the API at runtime; the browser loads the photos from myswitzerland.com.

**Terms** ([terms and conditions](https://developer.myswitzerland.io/terms-and-conditions/)):
- texts: CC BY-SA 4.0, shown with "SchweizMobil" as source and a link to the stage
- photos: each under its own copyright. A photo without copyright information may not be used, so only those
  with a copyright holder are kept (about 1 in 12 stages), shown with that holder as credit

## Types (`types.ts`)

- `StageInfo`: the stage's description (English), its myswitzerland.com page, and its credited photo if any

## Files

- `api.ts`: `fetchStageInfo`

## In the bundle

| File | Type | Content |
|---|---|---|
| `myswitzerland.json` | `Record<stage id, StageInfo>` | ~625 of 976 stages, ~260 kB (~80 kB gz), loaded when a stage opens |
