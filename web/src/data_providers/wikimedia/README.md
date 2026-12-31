# Wikimedia Commons

Photos of a place picked on the map, openly licensed, shown with their author and licence.

**Source:** the Wikimedia Commons API, asked live by the browser: the Commons file OpenStreetMap names for the place, if any,
then the photos taken within 150 m of it, nearest first, at most 12. Only JPEG photos with coordinates and a known licence
are kept. Only the place's coordinates (public data) are sent. Results are cached in the browser (IndexedDB,
`../../storage/`) for 30 days; an answer that Commons is too busy isn't.

## Types (`types.ts`)

- `Photo`: image URLs (800 and 1600 px), the Commons page, where it was taken, author, licence,
  description, and where along the stage (0 = start, 1 = end) and how far from the trail

## Files

- `api.ts`: `fetchPlacePhotos`
- `photos.ts`: the search, filtering, caching
