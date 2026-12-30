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
shelters (not the ones at bus stops); and accommodation and services: hotels (with their stars), guest houses,
B&Bs and hostels, campsites, bike rental (and bike sharing stations), swimming (lidos, bathing places, public
pools), sights (attractions, museums, castles) and public toilets (free or not, wheelchair accessible, a
changing table; not those for customers only). Each loads when its layer is first switched on (the largest,
water, ~130 kB compressed). The viewpoints also have the zoom each shows from (`level`) and its `rank`, from a score of their
view ([data/viewpoint](../../../../data/viewpoint/README.md)).

**Mountain restaurants** (`data/export/mountain_restaurants.py`, `places/restaurants.geojson`): which there are, their
names and heights come from swisstopo's swissNAMES3D (the buildings used as "Gasthof abgelegen", a remote inn, from
800 m up), as OpenStreetMap has no tag for them. Their opening hours, website, description and photo are
OpenStreetMap's, from the place within 150 m whose name shares a word.

**Other sports** the same way (`data/export/osm_sports.py`), one file each in `sports/`: the cross-country ski
trails (`piste:type=nordic`, with their grooming and difficulty) and the sledge runs (`piste:type=sled`), the
ways themselves and the ways of their piste routes. geo.admin.ch has no open data of SchweizMobil's ski and
sledging routes (only cycling, mountain bike and skating, below). The ski trails are
the largest file (~4,800 pieces, ~2.5 MB, ~600 kB compressed), loaded when their layer is first switched on.

**SchweizMobil's cycling, mountain bike and skating routes** are beside them (`sports/cycling.geojson`, `mtb.geojson`,
`skating.geojson`), though not OpenStreetMap's: made by `data/export/schweizmobil_routes.py` from geo.admin.ch's
`ch.astra.veloland`, `mountainbikeland` and `skatingland`, © FEDRO / SchweizMobil. Each line is a stretch with the same routes on
it (their numbers and names) and whether it's unpaved, a single trail, or by bus, train or lift. The largest is the mountain
bike's (~3.9 MB, ~1 MB compressed), then cycling (~2.6 MB, ~760 kB); each loads when its layer is first switched on.
`rides/<sport>.<number>.json` has one route for its panel (455, ~20 kB each, up to 300: length, climb, fitness, technique, stages, and along its
line the profile, the surfaces and how busy the roads are, from ARE's traffic model), loaded when it opens. Each of its stages has the same for itself. There are no times: the app estimates them (`app/src/ui/rides/rideText.ts`).

**Ski trails and sledge runs as whole trails**, for Snow sports' list, filters and trail panel
(`data/export/winter_trails.py`): OSM's piste routes as they are, and the other pieces joined where they touch
(see that file for the rules: names, line or network, facts by most length, time), with heights from swisstopo's
swissALTI3D (`data/export/swissalti.py`: lowest and highest point, a line's ascent, descent, slopes and profile).
`winter_trails.json` has one row per trail (~580, loaded with the activity), `winter_trails/<id>.json` one trail in
full (its line or pieces, profile, website, the nearest station), loaded when its panel opens; each line in
`sports/` carries the id of the trail a click on it opens (the shortest it's in).

**Peaks** for the Panorama's labels, the same way (`data/export/osm_peaks.py`): every `natural=peak` with a name and
a height in Switzerland and a band around it (longitude 5.0–11.6, latitude 45.2–48.2: Mont Blanc, Aosta, the
Grisons' and Tyrol's Alps, the Black Forest), a peak mapped twice once. They come as `peaks.json`, compact rows
`[lon, lat, height_m, name]` highest first (~24,000 peaks, ~400 kB compressed), loaded when the Panorama is first used.

## Types (`types.ts`)

- `HutCollection` / `HutFeature` / `HutProperties`: the SAC huts as GeoJSON points
- `PlaceKind`, `PlaceCollection` / `PlaceFeature` / `PlaceProperties`: the places
- `Peak`: one peak's row
- `SportKind`, `SportCollection` / `SportFeature`: the ski trails, sledge runs and SchweizMobil's routes as GeoJSON lines
- `TrailKind`, `TrailRow`, `TrailDetail` (and `TrailStyle`, `TrailGrade`, `TrailShape`): the whole trails

## Files

- `api.ts`: `fetchSacHuts`, `fetchPlaces`, `fetchPeaks`, `fetchSports`, `fetchTrailRows`, `fetchTrail`
