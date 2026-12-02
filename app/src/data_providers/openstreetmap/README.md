# openstreetmap

OpenStreetMap, © OpenStreetMap contributors, under the [ODbL](https://opendatacommons.org/licenses/odbl/).

**SAC huts**: the Swiss Alpine Club's huts and bivouacs, with height, beds, the section that runs them, website
and booking page. SAC publishes no open data of its huts; OpenStreetMap has them.

They are asked from the Overpass API at build time (`data/export/sac_huts.py`, run by `export_static.py`), not
by the browser: the public Overpass servers are often busy. Kept are the alpine huts and bivouacs in Switzerland
whose operator or name says SAC/CAS, the same hut mapped twice (or its winter room mapped apart) once. They come
as `sac_huts.geojson` in the static bundle (~60 kB, ~200 huts), loaded once per page.

## Types (`types.ts`)

- `HutCollection` / `HutFeature` / `HutProperties`: the huts as GeoJSON points

## Files

- `api.ts`: `fetchSacHuts`
