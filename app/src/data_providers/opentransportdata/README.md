# Open Journey Planner (trip lines)

The line of a public transport trip on the map: for the connections picked there and back, each leg along the
rails or road, and the walks between platforms.

**Source:** [Open Journey Planner 2.0](https://opentransportdata.swiss/en/cookbook/open-journey-planner-ojp/)
on opentransportdata.swiss (`POST https://api.opentransportdata.swiss/ojp20`, XML), asked live by the browser
with `IncludeLegProjection`. It is the same Swiss timetable as transport.opendata.ch (`../sbb`), which finds the
connections; this asks for one of them again, from its first to its last stop (timetable ids) at its
departure, and keeps the answer with the same departure and arrival. Only stop ids and times are sent.
Answers are kept for the page's lifetime (the last 20 trips). One trip is ~400 KB of XML, so only the picked
connections are asked, not all of them.

**Key:** a free API key (README, Configuration), put into the build by `vite.config.ts` as `__OJP_KEY__`, so
it is public in the site. Without one, `hasTrackKey()` is false and nothing is asked.

## Types (`types.ts`)

- `TripTrack`: GeoJSON, a line per leg (`kind` `pt` or `walk`, OJP's `mode`, the `line`, where to get off) and a
  point per change of vehicle (`kind` `change`, the station in `to`); `way`: there or back
- `TrackLeg`: one leg's line

## Files

- `api.ts`: `fetchTripTrack`, `hasTrackKey`
- `ojp.ts`: the request, reading the response (`DOMParser`), and picking the matching trip
