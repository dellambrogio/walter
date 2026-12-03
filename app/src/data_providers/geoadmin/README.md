# geoadmin

The federal geoportal's API, [api3.geo.admin.ch](https://api3.geo.admin.ch): asked live, when the visitor clicks
the map with the hiking trail closures switched on, which closures and detours are there
(`ch.astra.wanderland-sperrungen_umleitungen`, reported by the cantons to SchweizMobil; `identify`, in
English). The map draws the closures itself, as WMS tiles from wms.geo.admin.ch (`../../layers/trails.ts`).

## Types (`types.ts`)

- `Closure`: a closed trail or a detour: where, why, how long, a description, who reported it, a link and a
  document if there are

## Files

- `api.ts`: `fetchClosuresAt`
