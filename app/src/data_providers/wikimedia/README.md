# Wikimedia Commons

Photos along a stage, openly licensed, shown with their author and licence.

**Source:** the Wikimedia Commons API, asked live by the browser: a geosearch over boxes covering the
stage (`photo_boxes` in the stage file). Only stage coordinates (public data) are sent. Only JPEG photos
with coordinates and a known licence are kept, at most 500 m from the trail, at most 24, spread along the
stage. Results are cached in the browser (IndexedDB, `../../storage/`) for 30 days.

## Types (`types.ts`)

- `Photo`: image URLs (800 and 1600 px), the Commons page, where it was taken, author, licence,
  description, and where along the stage (0 = start, 1 = end) and how far from the trail

## Files

- `api.ts`: `fetchPhotos`
- `photos.ts`: the search, filtering, spreading along the stage, caching
