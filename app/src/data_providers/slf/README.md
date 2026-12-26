# SLF (avalanche bulletin)

Today's avalanche danger, for the Avalanches layer in Weather.

**Source:** the avalanche bulletin of the [SLF](https://www.slf.ch) (WSL Institute for Snow and Avalanche
Research), read by the browser itself from `aws.slf.ch/api/bulletin/caaml/en/geojson` (CAAML v6 as GeoJSON: ~150
warning regions with their outlines, ~2.4 MB, ~170 kB compressed; CORS open), once per page load. Open data under
CC BY 4.0: the source must show wherever it's used (the layer's attribution and ☰ Walter → Data). Nothing of the visitor's is
sent. SLF asks users of the API to join its bulletin mailing list to hear of changes.

Only the danger level and the avalanche problems per region: the bulletin's full text is on SLF's site (a click
on a region opens it).

## Types (`types.ts`)

- `AvalancheRegion`: a warning region's id, name, danger level (1-5, 0 without a rating) and its label ("3+"), the morning's and
  the afternoon's where they differ (`halves`; the bulletin's `earlier` and `later`, a rating for all day counts in both),
  its avalanche problems (type, elevation, aspects) and until when it's valid
- `AvalancheCollection`: the regions as GeoJSON polygons, for the map
- `BulletinFeature`: the part of SLF's feature that is read

## Files

- `api.ts`: `fetchAvalanches`, `region` (one feature's facts), `ratingText`, `BULLETIN_PAGE`, `WHITE_RISK_PAGE`, `LEVEL_NAMES`, `ATTRIBUTION`
