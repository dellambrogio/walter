# openstreetmap

OpenStreetMap, © OpenStreetMap contributors, under the [ODbL](https://opendatacommons.org/licenses/odbl/).

**SAC huts**: the Swiss Alpine Club's huts and bivouacs, with height, beds, the section that runs them, website
and booking page. SAC publishes no open data of its huts; OpenStreetMap has them.

They are asked from the Overpass API at build time (`data/export/sac_huts.py`, run by `export_static.py`), not
by the browser: the public Overpass servers are often busy. Kept are the alpine huts and bivouacs in Switzerland
whose operator or name says SAC/CAS, the same hut mapped twice (or its winter room mapped apart) once. They come
as `sac_huts.geojson` in the static bundle (~60 kB, ~200 huts), loaded once per page.

**Places** along the way, the same way (`data/export/osm_places.py`), one file each in `places/`:
mountain huts and bivouacs that aren't SAC's, drinking water, viewpoints, picnic sites and fireplaces, and
shelters (not the ones at bus stops). Each loads when its layer is first switched on (the largest, water,
~130 kB compressed).

**Peaks** for Look at's labels, the same way (`data/export/osm_peaks.py`): every `natural=peak` with a name and
a height in Switzerland and a band around it (longitude 5.0–11.6, latitude 45.2–48.2: Mont Blanc, Aosta, the
Grisons' and Tyrol's Alps, the Black Forest), a peak mapped twice once. They come as `peaks.json`, compact rows
`[lon, lat, height_m, name]` highest first (~24,000 peaks, ~400 kB compressed), loaded when Look at is first used.

## Types (`types.ts`)

- `HutCollection` / `HutFeature` / `HutProperties`: the SAC huts as GeoJSON points
- `PlaceKind`, `PlaceCollection` / `PlaceFeature` / `PlaceProperties`: the places
- `Peak`: one peak's row

## Files

- `api.ts`: `fetchSacHuts`, `fetchPlaces`, `fetchPeaks`
