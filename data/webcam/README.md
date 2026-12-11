# Webcams found by crawling

`just webcams` (`data/webcam/crawl.py`) gathers candidate webcam links from five sources, visits each once,
politely, and says what each one is: a live image Walter could show, a known viewer, a stale image, a page
without one, a dead link. The cameras worth showing go into the app's bundle for the Webcams layer.

```
just webcams                                   # everything (~1 h from an empty cache)
just webcams --only osm,manual                 # some sources
just webcams --only sites --sites 50           # a trial: the first 50 sites
just webcams --links-only                      # gather the links, visit nothing
just webcams --refresh                         # ignore the cache
```

## Sources

| Source | What | Code |
|---|---|---|
| `osm` | elements tagged `contact:webcam`, `webcam`, `surveillance(:type)=webcam`, or with any tag whose URL says webcam, from the local Geofabrik extract (`data/ref/otp/graph/switzerland.osm.pbf`, the trip planner's), read with GDAL's OSM driver. Overpass isn't used: overpass-api.de refuses this machine. | `sources.osm` |
| `schweizmobil` | the links in the good-to-know entries (arrival, directions, detours) of every hiking, snowshoe and winter hiking route, and of each stage of the national and regional hiking routes, from the API schweizmobil.ch's map uses (see `schweizmobil.py`), placed at the route's or stage's start | `schweizmobil.py` |
| `sites` | the websites of the bundle's lifts, SAC huts, mountain huts, viewpoints, hotels, guest houses, campsites, cross-country centres (their tourist offices and resorts) and sights (each host once, in that order): the home page, then up to 3 links on the same site whose URL or text says webcam / cam / Kamera / caméra, and any known viewer it embeds | `sources.sites` |
| `networks` | the camera lists the networks publish with each camera's place: foto-webcam.eu (`include/metadata.php`, its overview's) and Panomax (the panomax.com map's, `api.panomax.com/1.0/maps/panomaxweb`), those in a box around Switzerland, each as a link to its viewer page (cached a week) | `networks.py` |
| `manual` | `manual.csv` in this folder, if there is one (`url,name,lon,lat,note`): webcam pages found by hand | `sources.manual` |

## Verdicts

Rules in this order, the first that matches wins (`classify.py`):

| Verdict | Means |
|---|---|
| `link-only` | a site whose content may only be linked (bergfex: its terms), checked to answer, not read (`hosts.py`) |
| `not-webcam` | a host known not to be a camera (`hosts.py`, not visited), or a page that doesn't mention webcams |
| `blocked` | robots.txt says no, 401 / 403 / 429, or a challenge page |
| `dead` | no answer (DNS, timeout, TLS), 4xx, 5xx |
| `viewer` | the URL, or what the page embeds, is a known viewer (`viewers.py`: Roundshot, Panomax, Feratel, foto-webcam.eu, YouTube on a page about webcams, Yellow) |
| `image` | an image (the URL, or the page's webcam image) whose URL stays the same and that is renewed |
| `image-changing` | as `image`, but its URL changes between two loads of the page (a time in it) |
| `stale` | an image not renewed for 24 hours |
| `page-only` | a page about webcams where no image or viewer was found (often a JavaScript gallery) |

Renewed: its `Last-Modified`, else its EXIF date, else a date in its URL, is under 24 hours old; with none of
these, its hash differs from the last run's (`state.json`; the first run can't tell). Each image is loaded once
more with another site as Referer: `hotlink` says whether Walter could show it (`ok`) or not (`refused`), not
whether the site's terms allow it.

Links are merged into cameras (`merge.py`): the same image URL, viewer or page; else within 150 m with a shared
name word (two cameras each with its own image stay apart). Cameras placed outside Switzerland (OSM's border,
from the same extract) are left out; cameras without a place are kept.

## Politeness

`fetch.py`: robots.txt obeyed; one request at a time per host, 2 s apart (schweizmobil.ch 1 s); 16 hosts at
once; 20 s timeout; 2 redirects to another host at most; User-Agent `webcam-crawler/0.1`. Every answer is kept
in `data/processed/webcam/cache/` (24 hours; SchweizMobil's API a week), so a second run asks almost nothing:
pages are kept as text (up to 2 MB), images only as their hash, size and EXIF date, never the image.

## Output

In `data/processed/webcam/` (git-ignored):

- `links.jsonl`: every link from every source, one per line (`source`, `ref`, `url`, `name`, `lon`, `lat`, …);
- `webcams.geojson`: one feature per camera (`verdict`, `image`, `viewer`, `sources`, …; geometry null when no
  source placed it);
- `report.md`: counts per verdict, source and place kind, viewer kinds, hosts, the sources' overlap, examples,
  problems;
- `state.json`: the images' hashes, for the next run; `cache/`: the HTTP answers.

A whole run (all sources, no `--sites`) also writes `data/processed/static/webcams.geojson` for the app
(`bundle.py`): the cameras it can use, one per page and per place, MeteoSwiss's left out (the app has them from
MeteoSwiss). The Webcams layer shows both (`app/src/data_providers/webcams/`). It reaches the site with the
next `just publish-data`.

## Tests

`just test` (no network: a local HTTP server and made-up answers), in `tests/`: `test_fetch.py`, `test_sources.py`,
`test_schweizmobil.py`, `test_networks.py`, `test_viewers.py`, `test_classify.py`, `test_merge.py`, `test_bundle.py`.
