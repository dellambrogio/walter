# swisstopo

The Swiss federal mapping office. Three things come from here:

1. **Coordinates** (`geo.ts`): conversion between WGS84 (lon, lat) and the Swiss LV95 grid (metres), with
   swisstopo's approximate formulas (about 1 m accurate in Switzerland). Distances along a line.
2. **Trail routing** (`router/`): when the visitor draws a hike, the clicked points are snapped to the
   swissTLM3D hiking trail network and joined by the quickest walk (A* in a Web Worker). The trail graph
   comes as 5 km tiles in the static bundle (`trails/`, written by `data/export/graph_tiles.py`).
   Hiking times follow DIN 33466, as on the yellow signposts.
3. **Lifts**: cable cars, gondolas, chairlifts and lifts from swissTLM3D, with heights (`lifts.geojson`), and a
   link where there is one: the lift's website (OpenStreetMap, Wikidata) or its stops in the public timetable,
   for sbb.ch (`data/export/lift_links.py`).

The base map tiles are swisstopo too, but the map loads them itself (`../../basemap/`).

## Types (`types.ts`)

- `LonLat` (WGS84 degrees), `XY` (LV95 metres), `BBox` (west, south, east, north)
- `TrailRoute`: a routed hike: snapped waypoints, the path with heights, km, ascent, descent, hiking time,
  elevation `Profile`
- `LiftCollection` / `LiftFeature` / `LiftProperties` / `LiftKind`: the lifts as GeoJSON

## Files

- `api.ts`: `routeTrails`, `fetchLifts`
- `geo.ts`: coordinate conversion and distances
- `router/route.ts`: the router (snapping, A*, summary, profile)
- `router/tiles.ts`: decodes the trail graph tiles
- `router/worker.ts`, `router/client.ts`: runs the router in a Web Worker
