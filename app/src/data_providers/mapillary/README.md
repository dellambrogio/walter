# Mapillary

Street-level photos taken on a stage's trail, looking the way it goes, shown with their author and licence
(CC BY-SA 4.0) among the Wikimedia Commons photos in the stage's Photos.

**Source:** Mapillary's Graph API (`graph.mapillary.com/images`), asked live by the browser with the site's client
token: a search over the same boxes as the Commons one (`photo_boxes` in the stage file, each under Mapillary's
0.01 square degree limit), all at once. Only stage coordinates (public data) are sent. Kept: photos (not
panoramas) at most 30 m from the trail, facing at most 60° from the way it goes there (start to end), the newest one
in each twelfth of the stage. Results are cached in the browser (IndexedDB, `../../storage/`, key
`mapillary:<stage>`) for 7 days: the image URLs Mapillary gives are signed and expire after about a month.

**Token:** `__MAPILLARY_TOKEN__`, set by `vite.config.ts` from `MAPILLARY_TOKEN` or `.secrets/mapillary.access.token`
(README, Configuration). It must be the app's **Client token** (its Access Token); the Client secret looks the same
and works for Mapillary's vector tiles, but its searches come back empty and every image id answers "does not
exist". Without a token the provider returns no photos.

**Coverage** (a probe in Dec 2026, 40 stages, a point every 2 km): a photo within 100 m at about half the points
below 1000 m, a quarter at 1000-1500 m, under a tenth above 2000 m; most taken from cars where the trail follows or
crosses a road.

## Types (`types.ts`)

- `StreetPhoto`: image URLs (1024 and 2048 px), the photo's page in Mapillary's viewer, where it was taken and
  which way the camera faced, when, by whom, and where along the stage (0 = start, 1 = end) and how far from the
  trail

## Files

- `api.ts`: `fetchStreetPhotos`, `LICENCE`
- `photos.ts`: the search, the filtering (on the trail, looking along it), spreading along the stage, caching
