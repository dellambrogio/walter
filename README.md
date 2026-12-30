<div align="center">

<img src="media/artifacts/logo.gif" width="460" alt="Walter">

**Everything for your Swiss day hike, in one fast, free map**

[Open Walter](https://heywalter.ch/) •
[What it does](#what-it-does) •
[Quick start](#quick-start) •
[Release notes](doc/release-notes.md) •
[Video](media/artifacts/walter.mp4)

[![Live](https://img.shields.io/badge/live-heywalter.ch-8a0d12)](https://heywalter.ch/)
[![Version](https://img.shields.io/github/package-json/v/dellambrogio/walter?filename=app%2Fpackage.json&label=version)](doc/release-notes.md)
[![Checks](https://github.com/dellambrogio/walter/actions/workflows/checks.yml/badge.svg?branch=main)](https://github.com/dellambrogio/walter/actions/workflows/checks.yml)
[![Deploy](https://github.com/dellambrogio/walter/actions/workflows/deploy.yml/badge.svg?branch=main)](https://github.com/dellambrogio/walter/actions/workflows/deploy.yml)
[![Licence: MIT](https://img.shields.io/badge/licence-MIT-green)](LICENSE)

**Stop juggling four apps for one hike.** Walter brings the map, the trails, the weather and the trains together: every
SchweizMobil stage on swisstopo maps, with trail closures and door-to-door connections for the day you pick.

**See the day before you go:** fog and clouds on the 3D map, up to 5 days ahead, so you know where the trail comes out
above them, and a flyover of the whole route.

![Walter: search, pick a hike, see it in 3D, the trail closures, draw and save your own hike](media/artifacts/walter.gif)

</div>

![Walter in 3D: Via Alpina stage 11, Grindelwald → Wengen → Lauterbrunnen, below the Eiger, Mönch and Jungfrau, with the elevation profile and the weather](media/artifacts/screenshot-3d.jpg)

## What it does

- **Find a hike**: search, and filter by distance, time, ascent, difficulty, the journey from your station and favourites.
- **Plan the day**: elevation profile, weather, connections there and back, and a plan of the whole day.
- **See the conditions**: fog, clouds, rain, snow and wind on the map for up to 5 days, trail closures, slopes over
  30° and wildlife areas.
- **Draw your own**: My Hikes follow the trails; save them in the browser, edit them, share them as a link.
- **Look around**: the map in 3D, a Flyover along the hike, and the names of the peaks you can see from a place.

Winter too: snowshoe and winter hiking trails. What's new is in the [release notes](doc/release-notes.md).

## How it runs

A static site on GitHub Pages, with no server of its own. The data bundle is built locally and published as a GitHub
Release; GitHub Actions builds the site with it on every push to `main`, and refreshes the weather whenever MeteoSwiss
has a newer run ([doc/cron-jobs.md](doc/cron-jobs.md)). The browser asks for the rest itself: connections, forecasts, photos.

```
your machine                         GitHub                                browser
data scripts + PostGIS  ─ export ─►  Release (data bundle)  ─┐
                                     Actions: deploy.yml  ◄──┘  ────────►  heywalter.ch
                                       push to main                         ◄── MeteoSwiss, timetables, …
```

## Quick start

Needs Node 24, Python 3 and [just](https://just.systems); Docker (with Compose v2.24+) only to build the data.

```bash
python3 -m venv .venv && .venv/bin/python -m pip install -r data/requirements.txt   # once

just fetch-data        # the site's data bundle, ready made (~180 MB): enough to work on the app
just export-static     # or build it, from the build database (doc/data-management.md)
just weather           # today's weather, for the local app: run it again on a new day
just dev               # the app on http://localhost:5173/ with hot reload
just test              # vitest + pytest
just deploy            # merge the branch into main, push, and follow the deploy
just android           # install the Android app, with the site and its data in it, on the phone connected by USB
just ios               # the iPhone app's files, then its project in Xcode, on a Mac
just ios-sim           # the iPhone app, built and started in a simulator, on a Mac
just                   # list all tasks
```

## Configuration

Two optional API keys go into the build, and one into the data bundle. Without one, everything works except what it's
for. Where to get and put them: [doc/api-keys.md](doc/api-keys.md).

| Key | For |
|---|---|
| Open Journey Planner 2.0 | the trip's line on the map |
| Mapillary | street-level photos |
| MySwitzerland | stage descriptions |

## Where things are

| Folder | What | More |
|---|---|---|
| `app/` | the web app (React) | [app/README.md](app/README.md) |
| `android/` | the Android app: the site's files and data in it, updated from the live site | |
| `ios/` | the iPhone app: the same, for Xcode | [ios/README.md](ios/README.md) |
| `data/` | the scripts that build the data bundle | [data/README.md](data/README.md) |
| `doc/` | release notes, data management, data providers, cron jobs, weather, scores | [doc/data-management.md](doc/data-management.md) |
| `qa/` | test cases and their AI runner | [qa/README.md](qa/README.md) |
| `perf/` | performance runner | |
| `experimental/` | personal scripts the app doesn't use | |

## Privacy

- **Visitors**: My Hikes, favourites and the start station stay in the browser. To look up connections, the start station,
  the hike's start and end and the time go to transport.opendata.ch, and a picked connection's stop ids and times to
  opentransportdata.swiss.
- **Statistics**: visits and the names of the features used are counted with [Umami Cloud](https://umami.is), without
  cookies, never which hike, station or place. Not for who switched it off (Data → User data) or whose browser sends Do
  Not Track. What's sent is all in [`app/src/analytics/`](app/src/analytics/).
- **Personal data**: the site and its Release hold public Swiss data only. Walter began as a map of my own hikes, from my
  Google Maps Timeline; that data stays on my machine, in git-ignored folders of `experimental/`. Never publish what
  the scripts there make: it contains personal locations.

## Data and licences

Walter's own code is under the [MIT licence](LICENSE). The licence doesn't cover the data, maps, texts and photos, which keep their
providers' terms (all of them in [doc/data-providers.md](doc/data-providers.md)):

- MeteoSwiss local forecasts and ICON models: open data, source "MeteoSwiss".
- swisstopo base maps, swissTLM3D and swissALTI3D: open government data, "© swisstopo".
- SchweizMobil routes (`ch.astra.wanderland`) and the snowshoe and winter hiking trails
  (`ch.astra.schneeschuhwanderwege`, `ch.astra.winterwanderwege`) via geo.admin.ch: open use with source,
  "© FEDRO / SchweizMobil".
- Stage descriptions from SchweizMobil via Switzerland Tourism's open data
  ([terms](https://developer.myswitzerland.io/terms-and-conditions/)): CC BY-SA 4.0, credited to SchweizMobil
  with a link to the stage. Their photos keep their own copyright: only those with a copyright holder are shown,
  credited.
- Wikimedia Commons photos: each with its own licence and author, shown with the photo.
