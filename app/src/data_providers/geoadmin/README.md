# geoadmin

The federal geoportal's API, [api3.geo.admin.ch](https://api3.geo.admin.ch): asked live, when the visitor clicks
the map with the hiking trail closures switched on, which closures and detours are there
(`ch.astra.wanderland-sperrungen_umleitungen`, reported by the cantons to SchweizMobil; `identify`, in
English). The map draws the closures itself, as WMS tiles from wms.geo.admin.ch (`../../layers/trails.ts`).

Also asked live, as the visitor types in the search (from 2 letters, 250 ms after the last key): places by name, from
the `SearchServer` (`type=locations`, origins `gg25` municipalities, `kantone`, `district` and `gazetteer`, swisstopo's
names). Of the gazetteer only the villages, peaks and passes, valleys and massifs, landscapes and lakes are kept,
not its buildings, roads, rail tracks, stops or field names (`places.ts`).

## Types (`types.ts`)

- `Closure`: a closed trail or a detour: where, why, how long, a description, who reported it, a link and a
  document if there are
- `Place`: a place found by name: its name, what it is (Peak, Municipality, Landscape…), its canton and
  municipality, its point and an area's extent

## Files

- `api.ts`: `fetchClosuresAt`, `fetchWildlifeAreas`, `fetchDogAreas`, `searchPlaces`
- `places.ts`: the search's results as places (which kinds are kept, each place once, the best matches first)
