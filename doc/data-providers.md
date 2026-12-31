# Data providers

Where Walter's data comes from. Each service has a folder in [`web/src/data_providers/`](../web/src/data_providers/),
with its details in the folder's own README. How they work in the code, and how to add one, is in
[`web/src/data_providers/README.md`](../web/src/data_providers/README.md).

There are two ways for data to reach the browser:

- **Live**: the browser asks the service itself; Walter has no server of its own.
- **Bundle**: prepared beforehand into the [static bundle](../web/src/data_providers/README.md#the-static-bundle), served with the site.

## Hikes, trails and places

| Provider | Source | What Walter gets | How |
|---|---|---|---|
| [swissmobility](../web/src/data_providers/swissmobility/README.md) | SchweizMobil's open data on geo.admin.ch | hiking routes and stages, snowshoe and winter hiking trails | bundle |
| [schweizmobil](../web/src/data_providers/schweizmobil/README.md) | schweizmobil.ch's own API (WISPO, the Swiss snow report) | whether a snowshoe or winter hiking trail is open today, and a link to its snow report | live |
| [swisstopo](../web/src/data_providers/swisstopo/README.md) | swisstopo (swissTLM3D, swissNAMES3D) | the trails and streets for drawing a hike, lifts, mountain restaurants, coordinate conversion | bundle; routing runs in the browser |
| [geoadmin](../web/src/data_providers/geoadmin/README.md) | geo.admin.ch, the federal geoportal's API | closures and detours of the hiking trails and the cycling, mountain bike and skating routes, at a clicked point and along a hike or route, places by name for the search | live |
| [openstreetmap](../web/src/data_providers/openstreetmap/README.md) | OpenStreetMap (Overpass API) | SAC huts, places along the way, mountain restaurants' opening hours and websites, peaks, ski trails and sledge runs, lift websites | bundle |
| [myswitzerland](../web/src/data_providers/myswitzerland/README.md) | Switzerland Tourism's open data | stage descriptions, cross-country centres and routes | bundle; [key](#keys) |

## Getting there

| Provider | Source | What Walter gets | How |
|---|---|---|---|
| [bav](../web/src/data_providers/bav/README.md) | Federal Office of Transport (BAV) | every public transport stop and what serves it | bundle |
| [sbb](../web/src/data_providers/sbb/README.md) | transport.opendata.ch, the Swiss timetable | the stops near a hike, connections there and back | live, cached 5 minutes |
| [opentransportdata](../web/src/data_providers/opentransportdata/README.md) | Open Journey Planner on opentransportdata.swiss | the line on the map of a picked connection | live; [key](#keys) |
| [sharedmobility](../web/src/data_providers/sharedmobility/README.md) | sharedmobility.ch (Federal Office of Energy) | Mobility car sharing stations | live, cached a day |

## Weather and safety

| Provider | Source | What Walter gets | How |
|---|---|---|---|
| [meteoswiss](../web/src/data_providers/meteoswiss/README.md) | MeteoSwiss's local forecast | the forecast for a hike, up to 9 days, and hour by hour | bundle, refreshed by the deploy; the days live when that is old |
| | MeteoSwiss's weather cameras | webcams | live, cached a day |
| | MeteoSwiss's snow measurements | snow depth and fresh snow at the stations | live, cached 30 minutes |
| | MeteoSwiss's ICON-CH1 and ICON-CH2 models | fog, snow depth, wind, clouds with rain, snow and storms | bundle, refreshed by the deploy |
| [slf](../web/src/data_providers/slf/README.md) | the SLF's avalanche bulletin and accident list | today's danger level and avalanche problems per region; this season's avalanche accidents | in the bundle, afresh by every deploy; the bulletin live when that copy is old |

## Photos and webcams

| Provider | Source | What Walter gets | How |
|---|---|---|---|
| [wikimedia](../web/src/data_providers/wikimedia/README.md) | Wikimedia Commons | openly licensed photos of a place | live, cached 30 days |
| [mapillary, only in `app/`](../app/src/data_providers/mapillary/README.md) | Mapillary (Meta) | street-level photos looking along the trail | live, cached 7 days; [key](#keys) |
| [webcams](../web/src/data_providers/webcams/README.md) | our own [crawl](../data/webcam/README.md) of OpenStreetMap, SchweizMobil's route API, the bundle's places' websites (lifts, huts, viewpoints, shelters, hotels, guesthouses, campsites, swimming spots, cross-country centres, ski and bike rentals, sights), foto-webcam.eu's and Panomax's camera lists, and `manual.csv` | webcams beyond MeteoSwiss's | bundle; images load from each camera's site |

## Not a provider

- **Base maps** (swisstopo): the map loads its tiles itself, see [`web/src/basemap/`](../web/src/basemap/).
- **The Flyover's landscape** (swisstopo's 3D terrain, aerial photos and buildings): drawn with CesiumJS, see
  [`web/src/ui/modes/flyover/`](../web/src/ui/modes/flyover/).
- **The visitor's own data** (start station, My Hikes, favourites): kept in their browser, see
  [`web/src/storage/`](../web/src/storage/).
- **Umami** (umami.is): gets data instead of giving it, the count of visits and features used, see
  [`web/src/analytics/`](../web/src/analytics/).

## Licences and credits

Walter shows other people's data, each under its own terms. This is what the code records for each source, not legal
advice: the source's own terms decide.

| Data | Licence or terms | Credit |
|---|---|---|
| SchweizMobil routes, stages, snowshoe and winter hiking trails, cycling, mountain bike and skating routes, closures (via geo.admin.ch) | [open use, source required](https://opendata.swiss/en/terms-of-use/#terms_by) | © FEDRO / SchweizMobil |
| Traffic on the cycling, mountain bike and skating routes' roads (ARE's national traffic model, via geo.admin.ch) | [open use, source required](https://opendata.swiss/en/terms-of-use/#terms_by) | © Federal Office for Spatial Development ARE |
| swisstopo base maps, swissTLM3D, swissNAMES3D, swissALTI3D, swissBOUNDARIES3D | free use, also commercial, source required: its [terms](https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices) | © swisstopo |
| swissALTIRegio (the viewpoints' ranking and best views) | free use, also commercial, with [its own source reference](https://www.swisstopo.admin.ch/en/height-model-swissaltiregio) | that reference, whole: swisstopo and the neighbouring countries' sources |
| Public transport stops (via data.geo.admin.ch) | [open use, source required](https://opendata.swiss/en/terms-of-use/#terms_by) | © FOT (BAV) on the map; öV-Haltestellen Bundesamt für Verkehr BAV in the bundle |
| Parks, forest layers (map tiles from geo.admin.ch) | [open use, source required](https://opendata.swiss/en/terms-of-use/#terms_by) | © FOEN, some with WSL |
| Guardian dogs (map tiles from geo.admin.ch) | [open use](https://opendata.swiss/en/terms-of-use/#terms_open) | © FOEN |
| Wildlife areas (map tiles and areas from geo.admin.ch) | not stated in their [record](https://www.geocat.ch/geonetwork/srv/eng/catalog.search#/metadata/4a0c8bc7-89d1-484e-a34a-454a31267c41): the data is the cantons' | © FOEN |
| Mobility car sharing stations | [open use, source required](https://github.com/SFOE/sharedmobility/blob/main/Access%20the%20data.md) | © sharedmobility.ch (SFOE) |
| MeteoSwiss forecast, weather cameras, snow measurements, ICON models | [CC BY 4.0](https://opendatadocs.meteoswiss.ch/general/terms-of-use); whether that covers the weather cameras' images isn't settled | MeteoSwiss; the snow depth also SLF |
| SLF avalanche bulletin | [CC BY 4.0](https://www.slf.ch/en/services-and-products/slf-data-service/) | SLF, wherever it's shown |
| SLF avalanche accidents of the season | CC BY 4.0 (the SLF's data service) | WSL Institute for Snow and Avalanche Research SLF, with the date they were retrieved |
| OpenStreetMap | [ODbL](https://opendatacommons.org/licenses/odbl/) | © OpenStreetMap contributors |
| Wikidata | CC0 | none needed |
| Stage descriptions and cross-country routes (Switzerland Tourism) | CC BY-SA 4.0, under the API's [terms](https://developer.myswitzerland.io/terms-and-conditions/) | SchweizMobil, with a link to the stage |
| Stage photos (Switzerland Tourism; in the bundle, only `app/` shows them) | each under its own copyright | the copyright holder, with the photo |
| Wikimedia Commons photos | each under its own licence | author and licence, with the photo |
| Mapillary photos (only in `app/`) | CC BY-SA 4.0, under its [terms](https://www.mapillary.com/terms) | author, licence and Mapillary's logo linked to the photo, with the photo |
| Timetable (transport.opendata.ch, Open Journey Planner) | open data, under opentransportdata.swiss's [terms](https://opentransportdata.swiss/en/terms-of-use/) | Timetable data: opentransportdata.swiss, in the Data dialog |
| Crawled webcams | each site's own; the images aren't copied into the bundle | the site, in the webcam's panel |
| 3D terrain (Terrain Tiles on AWS) | [each source's own](https://registry.opendata.aws/terrain-tiles/) | Terrain © Mapzen, AWS Open Data |

The search and the closures' details come from api3.geo.admin.ch: free without registration, within
[fair use](https://www.geo.admin.ch/en/general-terms-of-use-fsdi), each dataset under its own terms. No licence is recorded
yet for schweizmobil.ch's snow report. Whether Open Journey Planner's key may
be public in the site isn't settled either.

What the terms of three of them add:

- **OpenStreetMap:** our files made from it are under the ODbL too, free to download with a link to the licence
  (`ATTRIBUTION.md`). A map showing its data must [credit it where people see it without opening
  anything](https://osmfoundation.org/wiki/Licence/Attribution_Guidelines) (it may fold away after five seconds or when the
  map moves): the © bottom left does (`web/src/ui/map/mapCredits.ts`), from each source's `attribution`. Overpass's public servers aren't
  [for an app's visitors](https://dev.overpass-api.de/overpass-doc/en/preface/commons.html): only the export asks them.
- **Switzerland Tourism:** the texts and routes may be stored and republished under the same licence, with the source
  and a link back to the page; the key may not be passed on; we have to keep our copy up to date.
- **Mapillary** (only in `app/`): its terms don't forbid a client token in a public page, and ask for its logo with a link. Its photos may not
  be used for turn-by-turn navigation.

Rules that follow from these:

- A photo without a known licence or copyright holder isn't shown.
- SchweizMobil's own photos aren't used: they are copyrighted, to be viewed only on its site.
- The MySwitzerland key never goes into the bundle: the terms forbid passing it on.
- A site whose terms allow only a link (such as bergfex) is linked, not read by the webcam crawl.

The credits show in three places: on the map (the ©, of the layers that are on), in the menu (Walter's logo) → Data, each with its provider, and in the bundle's
`ATTRIBUTION.md` (written by `data/export/export_static.py`). A new source needs its credit there, and a row here.

## Keys

Two providers need a free key: `myswitzerland` when the bundle is built, `opentransportdata` when the
site is (and `mapillary` in `app/`). How to get each one and where it goes: [api-keys.md](api-keys.md).
