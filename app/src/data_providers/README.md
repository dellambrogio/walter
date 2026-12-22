# Data providers

Where Walter's data comes from. Each folder is one source with:
- `api.ts`: the functions the UI calls (`fetchStages`, `fetchWeather`, `fetchConnections`, ...); it also
  re-export the provider's types
- `types.ts`: exactly what data comes out

Some providers build on others: the forecast and the photos need the stage (`swissmobility`), the
connections need the stage and the start station (`../storage`).

| Folder | Source | What comes out | How it gets here |
|---|---|---|---|
| [`swissmobility/`](swissmobility/README.md) | SchweizMobil (Wanderland Schweiz; snowshoe and winter hiking trails) | routes, stages, stage tiles | prepared at build time into the static bundle |
| [`swisstopo/`](swisstopo/README.md) | swisstopo (swissTLM3D) | coordinates, trail routing, lifts | trails, streets and lifts in the static bundle; routing runs in the browser |
| [`bav/`](bav/README.md) | Federal Office of Transport (FOT), its stops dataset on data.geo.admin.ch | the public transport stops and what serves them (train, bus, tram, boat, lifts) | prepared at build time into the static bundle |
| [`sbb/`](sbb/README.md) | Swiss public transport timetable | stops, live connections | asked live from transport.opendata.ch |
| [`opentransportdata/`](opentransportdata/README.md) | Open Journey Planner (opentransportdata.swiss) | the line of a picked connection, along the rails and roads | asked live (needs an [API key](https://api-manager.opentransportdata.swiss), in the build) |
| [`sharedmobility/`](sharedmobility/README.md) | sharedmobility.ch (Federal Office of Energy, GBFS) | the Mobility car sharing stations | asked live, cached a day in the browser |
| [`meteoswiss/`](meteoswiss/README.md) | MeteoSwiss local forecast, weather cameras, snow measurements, ICON-CH1 and ICON-CH2 models | 9-day forecast per stage or hike; the webcams; snow depth at the stations; the sea of fog; the wind and gusts; the rain, snowfall, clouds and storms on the map | forecast, webcams and snow depth asked live from MeteoSwiss's open data (~6 MB; webcams ~40 kB; snow ~350 kB), cached 3 h (webcams a day, snow 30 min) in the browser; the fog, the model's snow depth, the wind and the rain and snow prepared into the static bundle (`just fog`, `just snow`, `just wind`, `just clouds`) |
| [`slf/`](slf/README.md) | SLF avalanche bulletin | today's danger level and avalanche problems per warning region | asked live from aws.slf.ch (~170 kB), once per page load |
| [`webcams/`](webcams/README.md) | webcams found by crawling (data/webcam): hotels', huts', lifts' and tourist offices' sites, OpenStreetMap, SchweizMobil's route links | cameras with a live image, a Roundshot panorama or a link | prepared by hand into the static bundle (`just webcams`); the images load from each camera's site |
| [`openstreetmap/`](openstreetmap/README.md) | OpenStreetMap (Overpass API) | the SAC huts; places: mountain huts, water, viewpoints, picnic sites, shelters, accommodation, bike rental, swimming, sights; cross-country ski trails and sledge runs; peaks; lift websites | prepared at build time into the static bundle |
| [`schweizmobil/`](schweizmobil/README.md) | schweizmobil.ch's own API (WISPO, the Swiss snow report) | whether a snowshoe or winter hiking trail is open today, and its resort's snow report | asked live when a winter trail opens, once per trail and page load |
| [`geoadmin/`](geoadmin/README.md) | geo.admin.ch API (federal geoportal) | the hiking trail closures and detours at a clicked point; places by name for the search (towns, regions, peaks, valleys, lakes) | asked live from api3.geo.admin.ch |
| [`wikimedia/`](wikimedia/README.md) | Wikimedia Commons | openly licensed photos near a stage | asked live, cached 30 days in the browser |
| [`mapillary/`](mapillary/README.md) | Mapillary (Meta), street-level photos | photos taken on a stage's trail, looking along it, with their direction | asked live (needs a [client token](https://www.mapillary.com/dashboard/developers), in the build), cached 7 days in the browser |
| [`myswitzerland/`](myswitzerland/README.md) | Switzerland Tourism open data (SchweizMobil stages and cross-country routes), with OpenStreetMap | stage descriptions, credited photos, cross-country centres and the routes a ski trail is on | prepared at build time into the static bundle (needs an [API key](https://developer.myswitzerland.io/sign-up/)) |

The base map tiles (swisstopo WMTS) are not here: the map loads them itself, see `../basemap/`.
The visitor's own data (start station, My Hikes, photo cache) is in `../storage/`.

## The static bundle

The build (`data/export/export_static.py`) writes the bundle the site serves under `<base>/data/`:
`stages.json`, `stages/<id>.json`, `routes.json`, `stages.pmtiles`, `lifts.geojson`, `trails/`, `myswitzerland.json`, `xc_centres.json`, `xc_routes.json`, `sac_huts.geojson`, `places/`, `sports/`, `stops.json`; `fog/` and `snow/` come from `data/weather/fog.py` and `snow.py` (`just fog`, `just snow`), `webcams.geojson` from `data/webcam/crawl.py` (`just webcams`); they are kept when the rest is rebuilt. A local build can add a personal bundle (`personal/hikes.geojson`,
`personal/travel.json`), which is never deployed. `bundle.ts` loads all of these files (each once per page load), asking again when the server or the connection fails for a moment. A service's JSON is asked with `askJson` (`json.ts`), which
puts it in the loading indicator; anything else fetched goes through `track()` (`../ui/shared/loading.ts`).
