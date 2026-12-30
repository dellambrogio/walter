# bav

The public transport stops of the Federal Office of Transport (FOT, Bundesamt für Verkehr BAV): its dataset
"Haltestellen des öffentlichen Verkehrs" (from DiDok), open data on data.geo.admin.ch, credited "öV-Haltestellen
Bundesamt für Verkehr BAV".

They are downloaded at build time (`data/export/bav_stops.py`, run by `export_static.py`; ~3 MB, kept in
`data/raw/bav/` for when the download fails), not by the browser. Kept are the stops valid on the day of the export
(not the railway's other operating points), each with the means of transport that serve it. They come as
`stops.json` in the static bundle, compact rows `[lon, lat, name, modes]` (~27,000 stops, ~500 kB compressed),
loaded when the Stops layer is first switched on. The map draws them with symbols of its own, one per means of
transport (`../../layers/stops.ts`); with a bundle older than the file, FOT's own map tiles instead.

The stops a hike starts and ends at, and the connections, come from the timetable: see `../sbb/`.

## Types (`types.ts`)

- `StopRow`: one stop's row
- `StopMode`: a means of transport (train, rack railway, funicular, cable car, chairlift, boat, metro, tram, bus,
  elevator)

## Files

- `api.ts`: `fetchStops`
