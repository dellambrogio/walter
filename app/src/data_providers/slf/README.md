# SLF (avalanche bulletin and accidents)

Today's avalanche danger and this season's avalanche accidents, for the Avalanches layer in Weather.

**Source:** the avalanche bulletin of the [SLF](https://www.slf.ch) (WSL Institute for Snow and Avalanche
Research), read by the browser itself from `aws.slf.ch/api/bulletin/caaml/en/geojson` (CAAML v6 as GeoJSON: ~150
warning regions with their outlines, ~2.4 MB, ~170 kB compressed; CORS open), once per page load. Open data under
CC BY 4.0: the source must show wherever it's used (the layer's attribution and ☰ Walter → Data). Nothing of the visitor's is
sent. SLF asks users of the API to join its bulletin mailing list to hear of changes.

Only the danger level and the avalanche problems per region: the bulletin's full text is on SLF's site (a click
on a region opens it).

**The accidents:** the SLF's [list of this season's reported avalanches that caught someone](https://www.slf.ch/en/avalanches/avalanches-and-avalanche-accidents/all-reported-avalanche-accidents-in-current-year/),
a CSV that the browser can't read itself (no CORS), so `data/weather/accidents.py` (`just accidents`, and every deploy) puts it in the
bundle as `accidents/index.json`. CC BY 4.0; the credit is the institute's full name and the date the list was retrieved (the legend). The SLF says
places may be inaccurate and the list isn't updated daily: the legend says so. Another season's list (from an old bundle) isn't shown.

## Types (`types.ts`)

- `AvalancheRegion`: a warning region's id, name, danger level (1-5, 0 without a rating) and its label ("3+"), the morning's and
  the afternoon's where they differ (`halves`; the bulletin's `earlier` and `later`, a rating for all day counts in both),
  its avalanche problems (type, elevation, aspects) and until when it's valid
- `AvalancheCollection`: the regions as GeoJSON polygons, for the map
- `BulletinFeature`: the part of SLF's feature that is read

## Files

- `accidents.ts`: `fetchAccidents`, `accidentLines` (the tooltip's), `accidentsSource` (the credit), `ACCIDENTS_PAGE`
- `api.ts`: `fetchAvalanches`, `region` (one feature's facts), `ratingText`, `BULLETIN_PAGE`, `WHITE_RISK_PAGE`, `REPORTED_AVALANCHES_PAGE` (the avalanches people report: only linked, as their data has no public API), `LEVEL_NAMES`, `ATTRIBUTION`
