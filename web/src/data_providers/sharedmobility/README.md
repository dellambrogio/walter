# Shared mobility (car sharing)

Where to pick up a car near a hike: the Mobility car sharing stations, for the Car sharing layer (More layers → Getting around).

**Source:** [sharedmobility.ch](https://sharedmobility.ch), the Federal Office of Energy's open data on Swiss
shared mobility (a [GBFS](https://gbfs.org) feed), read by the browser itself. `api.sharedmobility.ch/station_information.json` holds every provider's stations (~13,000, ~3.3 MB, the
server doesn't compress it); we keep Mobility's (~1,900). (The same file on `sharedmobility.ch` itself
sends two `Access-Control-Allow-Origin` values, which browsers refuse.) Cached in the browser (IndexedDB, `../../storage/`) for a day; if sharedmobility.ch
can't be reached, the older cached stations are used. Nothing of the visitor's is sent.

Only where the stations are: how many cars are free, and booking, are in Mobility's own app.

## Types (`types.ts`)

- `CarSharingCollection`: the stations as GeoJSON points
- `CarSharingProperties`: a station's id (`mobility:<number>`) and name

## Files

- `api.ts`: `fetchCarSharing`
- `stations.ts`: the download, the cache and `mobilityStations` (the GBFS file to our points)
