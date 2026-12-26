# Swiss public transport

How to get to a hike and back: the stops at both trail ends (the quickest to walk to, or the one picked), and live connections on a chosen date
from the visitor's start station (winter timetable, closed lifts and rail replacement buses included).

**Source:** [transport.opendata.ch](https://transport.opendata.ch), asked live by the browser. It serves the
Swiss timetable (SBB and all other operators). Only stop names, the start station and public trail-end
coordinates are sent. Answers are cached for 5 minutes. Each result also has a link to the same search on
sbb.ch, to buy a ticket: `https://www.sbb.ch/en?stops=Bern_I8507000~Lauterbrunnen_I8507492&day=…&time=08_00&moment=dep`,
the form sbb.ch puts in its own address bar (the lift links use it too), each stop by name and timetable id, or by
name alone when the id is missing. The JSON form of SBB's deep-linking guide (`stops=[{"value":…}]`) no longer
works: sbb.ch opens with an empty search. On a touch screen the link goes to the SBB Mobile app instead:
`https://app.sbbmobile.ch/timetable?from=…&to=…&time=<Unix seconds>&timemode=departure` (undocumented, read from
the Android app: stops by name, as the app doesn't look ids up). The app claims app.sbbmobile.ch, so it opens there
when Android lets it ("Open supported links"); otherwise the page offers to open the app or the stores.

The service gives the ten or so stops around a trail end: the five quickest to walk to are offered (`Stop.choices`), the
first picked unless the visitor picked another (`storage/stopPicks.ts`). A loop has the same stop at both ends. With none
within 1.5 km, three farther ones (up to 10 km) are, marked as far.

A trail end with no stop within 1.5 km but a lift station within 300 m (a lift outside the timetable, e.g.
Monte Carasso–Mornera) is reached through the lift: the stop is the one at the lift's other station, and its
time counts the walk there, the ride (by the lift's length and kind) and 5 minutes' wait. The lifts are swisstopo's
(`../swisstopo`, `lifts.geojson`).

The walk between a stop and the trail follows the hiking trails and streets, its climb counted (`routeTrails` of
`../swisstopo`), from the stop at the start and to it at the end, as up isn't down. Where no path is found (or the
paths can't be loaded within 8 s) it's the straight line at 4 km/h, marked as an estimate ("about 5 min walk").

Each live trip also keeps the timetable ids of its first and last stop (`from_id`, `to_id`), so
[`../opentransportdata`](../opentransportdata/README.md) can ask for the same trip's line.

The personal bundle can also hold precomputed travel times per stage (`personal/travel.json`, computed with
OpenTripPlanner by `data/preprocessing/travel_times.py`), in the same `Trip` format.

## Types (`types.ts`)

- `Connections`: everything for one hike on one date: the stops, the trips out and back, when the way back
  starts (`back_after`), sbb.ch links
- `Trip`: one connection (depart, arrive, transfers, legs)
- `Leg`: one vehicle or walk (`Mode`, line, from, to, times, delay)
- `Stop`: a stop near a trail end, with the walk to it (and the lift between, when only a lift reaches the trail)
- `StageStops`: the stops at a stage's start and end, without a start station (the stage panel's stop buttons)
- `Lift`: a lift's name, website, kind, length and its two stations, for that
- `Station`: the visitor's start station
- `DayTravel`, `Day`: the precomputed travel on a reference Saturday or Sunday

## Files

- `api.ts`: `fetchLineConnections` (a stage, either way round, or a drawn hike), `fetchStageStops` (a stage's stops,
  whatever the start station), `findStations`, `nearestStop` (to name a drawn hike's end when the map has no name for it)
- `transport.ts`: the queries (`findStations`, `nearestStop`, `stopAt`, `stopsAt`, `dayConnections`) and the translation of the
  service's JSON into the types above
- `walk.ts`: the walk between a stop and the trail, along the paths
- `clock.ts`: times of day as minutes ("HH:MM" and back)
