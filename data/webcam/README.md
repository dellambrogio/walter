# Webcams found by crawling

`just webcams` (`data/webcam/crawl.py`) gathers candidate webcam links from five sources, visits each once,
politely, and says what each one is: a live image Walter could show, a known viewer, a stale image, a page
without one, a dead link. The cameras worth showing go into the app's bundle for the Webcams layer.

```
just webcams                                   # everything
just webcams --only osm,manual                 # some sources
just webcams --only sites --sites 50           # a trial: the first 50 sites
just webcams --links-only                      # gather the links, visit nothing
just webcams --refresh                         # ignore the answers kept
```

A crawl that is stopped (Ctrl-C) goes on from there at the next run. Two can't run at once in the same folder.

## Sources

Each has its own module in `sources/`, with a `links()` that gives its links; what isn't about one source (the HTTP client,
reading a page, the verdicts) stays outside.

| Source | What | Code |
|---|---|---|
| `osm` | elements tagged `contact:webcam`, `webcam`, `surveillance(:type)=webcam`, or with any tag whose URL says webcam, from the local Geofabrik extract (`data/ref/otp/graph/switzerland.osm.pbf`, the trip planner's), read with GDAL's OSM driver. Overpass isn't used: overpass-api.de refuses this machine. | `osm.py` |
| `schweizmobil` | the links in the good-to-know entries (arrival, directions, detours) of every hiking, snowshoe and winter hiking route, and of each stage of the national and regional hiking routes, from the API schweizmobil.ch's map uses (see `schweizmobil.py`), placed at the route's or stage's start | `schweizmobil.py` |
| `sites` | the websites of the bundle's lifts, SAC huts, mountain huts, viewpoints, hotels, guest houses, campsites, cross-country centres (their tourist offices and resorts) and sights (each host once, in that order): the home page, then up to 3 links on the same site whose URL or text says webcam / cam / Kamera / caméra, and any known viewer it embeds. A site is read again a day later, then after twice as long each time its webcam links are the same (30 days at most), half as long when they changed | `sites.py` |
| `networks` | the camera lists the networks publish with each camera's place: foto-webcam.eu (`include/metadata.php`, its overview's) and Panomax (the panomax.com map's, `api.panomax.com/1.0/maps/panomaxweb`), those in a box around Switzerland, each as a link to its viewer page (cached a week) | `foto_webcam.py`, `panomax.py` |
| `manual` | `manual.csv` in this folder, if there is one (`url,name,lon,lat,note`): webcam pages found by hand | `manual.py` |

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

A page's image: one whose URL or alt says webcam, cam or live, in an `<img>` (lazy-loaded ones too), else anywhere in
its source (a gallery's script, a CSS background), else in one of its first 3 iframes; 3 at most. One narrower than 200 px
is passed over: a button, or a thumbnail of another page's camera. An image whose URL changes
only in its query (`cam.jpg?t=…`) is kept without it when the site gives the same image that way.

Renewed: its `Last-Modified`, else its EXIF date, else a date in its URL, is under 24 hours old; with none of
these, its hash differs from the last run's (the first run can't tell). Each image is loaded once
more (once a week) with another site as Referer: `hotlink` says whether Walter could show it (`ok`) or not (`refused`), not
whether the site's terms allow it.

A Roundshot page names its camera's latest picture (`<name>.roundshot.com/cams/1969`): it's the viewer's `still` when
it is under 24 hours old. The link redirects to a host whose robots.txt keeps crawlers out, so the picture isn't loaded: the
time in the address it leads to says when it was taken.

Links are merged into cameras (`merge.py`): the same image URL, viewer or page; else within 150 m with a shared
name word (two cameras each with its own image stay apart). Cameras placed outside Switzerland (OSM's border,
from the same extract) are left out; cameras without a place are kept.

### Where a camera is

The place whose website led to a camera isn't where the camera is: a hotel's page on its resort's site has the resort's
webcams in its menu. So (`places.py`):

1. a Roundshot stands where its own settings say (`settings.json` next to its page, asked once a week), under its own
   name; one linked by its backend id gets them when a page asked has the same `hash`. OpenStreetMap's name stays when
   its place is within 500 m;
2. another camera is at its source's place only when it looks like that place's own: from OpenStreetMap, a network's list or
   `manual.csv`, yes; from SchweizMobil (a route's start), no; from a place's website, when the site is the place's (its
   home page, or its name in the address) and so are the webcam's page and image;
3. any other has no place, so it's in the results but not in the app. Building sites' cameras are left out altogether.

## Politeness

`fetch.py`:

- robots.txt obeyed, its `Crawl-delay` too (60 s at most); a refusal by this machine's own proxy isn't the site's:
  `dead`, not kept, and the crawl ends with a warning;
- one request at a time per host, 2 s apart (schweizmobil.ch 1 s); 4 at a time for the hosts of one domain; a host
  that answers 429 or 503 is asked once more after its `Retry-After`, and half as often from then on;
- 20 s without a byte, 60 s for a whole answer; 2 redirects to another host at most; User-Agent `webcam-crawler/0.1`;
- every answer is kept for 24 hours (SchweizMobil's API a week), so a second run asks almost nothing; an older one is
  asked again with its `ETag` or `Last-Modified`, and holds on if the site says it hasn't changed. Pages are kept as
  text (up to 2 MB), images only as their hash, size and EXIF date, never the image.

## Threads and processes

A crawl is mostly waiting: some 7,000 hosts with 2 or 3 requests each. So 128 hosts are worked on at once, each by a
thread, with at most 32 requests open (`fetch.by_host`, the hosts with the most links first). Reading the pages is
Python's own work, which threads can't share: it goes to 6 processes (`workers.py`). The slowest part from an empty
folder is SchweizMobil's API, one host with about 1,050 requests 1 s apart (once a week).

## What is kept

In this folder, all git-ignored (`--out DIR`: in DIR instead).

`results/`, written anew by each run:

- `links.jsonl`: every link from every source, one per line (`source`, `ref`, `url`, `name`, `lon`, `lat`, …);
- `webcams.geojson`: one feature per camera (`verdict`, `image`, `viewer`, `sources`, …; geometry null when no
  source placed it);
- `report.md`: counts per verdict, source and place kind, viewer kinds, hosts, the sources' overlap, examples,
  problems, and the links that became usable or stopped being so since the last whole run.

`raw/`, the crawl itself (`store.py`):

- `crawl.db`, a SQLite database:

  | Table | One row per |
  |---|---|
  | `runs` | run: when, its arguments, how many requests, links and cameras |
  | `fetches` | request sent: when, host, status, bytes, milliseconds, error |
  | `answers` | URL (and way of asking): its last answer; the text itself is in `pages/`, by its hash |
  | `images` | image: its hash, when it was last renewed, how often |
  | `sites` | place's website: when it was read, how long that holds |
  | `links` | link a source gave: the first and the last run that had it |
  | `findings` | camera found on a link, in each run: the verdict, image, viewer |

- `pages/`: the pages' text, gzipped, each different text once; those no answer needs any more are dropped at the end
  of a whole run, answers after 60 days;
- `osm.json`, `switzerland.geojson`: the elements with a webcam link and the border, from the OSM extract, read again
  when the extract changes.

`just webcams-ui` shows the database in the browser (`ui/`: a local server and one page, on http://127.0.0.1:8095/, for
this machine only, read only, also while a crawl runs):

- **Overview**: a run's verdicts, sources, HTTP answers, errors and slowest hosts, what changed since the whole run
  before, when the websites are read again, all the runs;
- **Links**: what was found on each link, on a map and in a list, with filters; a click gives a link's sources, verdicts
  run by run, answers, requests and the page's text as it was read, and a preview of each camera, loaded from its own
  site: its image, or its viewer (Roundshot, Panomax, Feratel, YouTube) when it has none;
- **Tables**: the rows of any table, filtered and sorted.

Or in SQL: for example, the slowest hosts of the last run, and a link's history:

```
sqlite3 data/webcam/raw/crawl.db "SELECT host, count(*), avg(ms) FROM fetches
  WHERE run = (SELECT max(id) FROM runs) GROUP BY host ORDER BY 3 DESC LIMIT 10"
sqlite3 data/webcam/raw/crawl.db "SELECT run, checked, verdict, note FROM findings WHERE url LIKE '%lugano.ch%'"
```

A whole run (all sources, no `--sites`, no `--out`) also writes `data/processed/static/webcams.geojson` for the app
(`bundle.py`): the cameras it can use, one per page and per place, MeteoSwiss's left out (the app has them from
MeteoSwiss). The Webcams layer shows both (`app/src/data_providers/webcams/`). It reaches the site with the
next `just publish-data`.

## Which show first on the map

The bundle says from which zoom each camera shows (`level`) and which is the better one (`rank`, 0 the best), MeteoSwiss's
too (`meteoswiss`, by station), so the map only reads them (`levels.py`):

1. from the whole country in, a camera joins if it's at least 44 px on the screen from those already there: they're
   spread evenly, and one that shows stays when zooming in; from zoom 13 all show;
2. the better picture is asked first: a 360° panorama, an image 1200 px wide or more, a smaller one. One without
   a picture, only a link, comes last and shows from zoom 13 only, even alone in its region;
3. then the more touristic place (`tourism.py`): the hotels (4 and 5 stars twice), lifts, sights and viewpoints of the
   bundle within 3 km.

`.venv/bin/python data/webcam/bundle.py` writes the app's file again from the last crawl's results, asking no site
anything: for a change to these rules, or newer places. MeteoSwiss's list is read by each whole crawl (`sources/meteoswiss.py`, kept
in `raw/meteoswiss.json`).

## Tests

`just test` (no network: a local HTTP server and made-up answers), in `tests/`: `test_fetch.py`, `test_store.py`, `test_workers.py`, `test_sources.py`,
`test_schweizmobil.py`, `test_networks.py`, `test_viewers.py`, `test_classify.py`, `test_merge.py`, `test_places.py`, `test_bundle.py`, `test_levels.py`,
`test_ui.py`.
