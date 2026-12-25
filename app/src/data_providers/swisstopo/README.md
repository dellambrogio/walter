# swisstopo

The Swiss federal mapping office. Three things come from here:

1. **Coordinates** (`geo.ts`): conversion between WGS84 (lon, lat) and the Swiss LV95 grid (metres), with
   swisstopo's approximate formulas (about 1 m accurate in Switzerland). Distances along a line.
2. **Trail routing** (`router/`): when the visitor draws a hike, each clicked point is snapped onto the nearest
   point of the swissTLM3D hiking trail network, or of another path or street near it (from a station or a door
   in town), and the points are joined by the quickest walk (A* in a Web Worker). The trail graph comes as 5 km
   tiles in the static bundle (`trails/`), the other paths and roads as 1 km tiles (`streets/`) loaded only
   within 1 km of the points, both written by `data/export/graph_tiles.py`; the streets cost twice their walking
   time there, so the line keeps to the trails where they go the same way. Without `streets/` (an older bundle)
   it routes on the trails alone.
   Hiking times follow DIN 33466, as on the yellow signposts. A SchweizMobil stage copied to My Hikes is
   routed along its line instead (`routeAlongTrails`): through the junctions within 30 m of it, with trails
   away from it costing more, so the copy keeps to the stage's trails. Only the junctions the plain router
   needs to walk the same way are kept as waypoints, so editing the copy later leaves the rest as it was. A
   stage that is mostly off the hiking trails (some accessible and winter routes) is refused, not copied.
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

- `api.ts`: `routeTrails`, `routeAlongTrails`, `fetchLifts`, `TRAIL_LINE_TILES` (the trails' lines, `trail_lines.pmtiles`)
- `geo.ts`: coordinate conversion and distances
- `router/route.ts`: the router (snapping, A*, summary, profile)
- `router/tiles.ts`: decodes the trail graph tiles
- `router/worker.ts`, `router/client.ts`: runs the router in a Web Worker
