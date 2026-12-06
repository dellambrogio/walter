# schweizmobil

schweizmobil.ch's own API (the one its map and app use), asked live from the browser: whether a snowshoe or winter
hiking trail is **open today**, as its resort reports it to the Swiss snow report (WISPO), and the link to that
report on MySwitzerland (snow.myswitzerland.com). The SchweizMobil app shows the same at the top of a trail.

Not to be mixed up with [`../swissmobility/`](../swissmobility/README.md): that is SchweizMobil's routes and trails
as open data from geo.admin.ch, prepared into the static bundle at build time.

**Source:** `https://schweizmobil.ch/api/4/wispo_snow_report/{snowshoe|winterhiking}/{number}.json`, by the trail's
SchweizMobil number (`route.number`, e.g. "121"); cantonal trails have none, so no status. The answer:
`{status: {content: OPEN|CLOSED|NOINFO|null}, isStationActive: {content: 1|0|null}, link: {content: url|null}}`;
a trail the snow report doesn't know answers 404 or an error object, read as no live report. The server allows
the site's origin (CORS) and caches an answer 15 minutes; the app asks once per trail and page load. Not
documented or promised by SchweizMobil: if it changes, the stage panel just shows no status.

## Files

- `types.ts`: `WinterStatus` (`status`: open, closed, noinfo, or null for no live report; `report`: the snow
  report's page while the resort reports), `WinterLand`
- `api.ts`: `fetchWinterStatus`; `parseStatus` (tested in `api.test.ts`)
