# Data management

Where Walter's data is, how to get it, and how to publish a new version. What each script reads and writes is in
[data/README.md](../data/README.md); the providers and their terms in [data-providers.md](data-providers.md).

## Where the data is

None of it is in git, only the name of the current Release (`data/release.txt`).

| Folder | What | Size | Where it comes from |
|---|---|---|---|
| `data/processed/static/` | the data bundle: all the app reads | ~310 MB | `just fetch-data`, or built with `just export-static` |
| `data/ref/` | source data: SchweizMobil, swissTLM3D, boundaries, heights, the timetable (`otp/gtfs.zip`) | ~3.9 GB | some downloaded by the scripts, some by hand |
| `data/raw/` | download caches: OpenStreetMap, stops, heights, the last Release | ~350 MB | the scripts |
| `data/webcam/raw/`, `data/viewpoint/raw/` | the webcam crawl's and the viewpoints' databases | ~310 MB | `just webcams`, `just viewpoints` |
| PostGIS (Docker) | the build database | | the `just load-…` tasks |

`data/ref/otp/graph/` (1.4 GB) is only for personal travel times: the bundle doesn't need it.

## Working on the app

The bundle is enough: no Docker, database or API key.

```bash
git pull
just fetch-data    # the Release named in data/release.txt (~180 MB)
just weather       # optional: today's forecasts
just dev
```

Run `just fetch-data` again when a pull changes `data/release.txt`. It replaces the bundle, but keeps the forecasts in
it. It doesn't replace one built on this machine, unless with `--force`.

## Building the bundle

Needed only to change what's in the data. Besides Docker, it takes:

1. **The source data**: `data/ref/` (without `otp/graph/`), `data/raw/`, `data/webcam/raw/` and `data/viewpoint/raw/`,
   from someone who has them. Share them privately, not in a Release: a Release is public, and not every source's terms
   have been checked for that.
2. **A MySwitzerland key of one's own**, for the stage descriptions: the terms forbid passing one on
   ([api-keys.md](api-keys.md)).
3. **The build database**, loaded once:

   ```bash
   just load-schweizmobil
   just load-winter
   just load-trails
   just load-lifts
   ```

Then `just export-static` builds the bundle. Without the key or the timetable it goes on, with only a message, and the
bundle has no stage descriptions or no timetable links: read what it prints.

## Publishing

Needs write access to the repository and the GitHub CLI, logged in (`gh auth login`).

```bash
git pull
just publish-data                 # a new Release, its name in data/release.txt
git add data/release.txt
git commit -m "New data: …"
git push                          # this deploys it
```

The site uses the new data only after the push. A Release holds the **whole** bundle, so the last one published
replaces everything: agree on who publishes, and start from the current data.

`just publish-data` refuses, before uploading anything, when:

| Why | What to do |
|---|---|
| `origin/main` has a newer `data/release.txt` | `git pull`, then as in the next row; `--force` doesn't skip this one |
| the bundle comes from another Release than the current one | `just fetch-data` or `just export-static`, then make the change again |
| something is missing, or over 20% smaller, than in the current Release | find out why; if it's meant, `just publish-data --force` |
| there's no `stages.json` | `just fetch-data` or `just export-static` |
| there's a `personal/` folder in the bundle | take it out: never publish it |

**Going back to older data:** put its Release's name in `data/release.txt`, commit and push.

## Forecasts

Fog, snow, wind, clouds, the local forecast, avalanches, avalanche accidents and closures are in the bundle too, but the site doesn't depend
on the Release for them: GitHub Actions makes them afresh ([cron-jobs.md](cron-jobs.md)). `just weather` is only for the
local app.

## Personal data

Personal data (own hikes, travel times) stays in the git-ignored folders of `experimental/` and in the build database's
tables `my_hike` and `sm_stage_travel`. Never share a dump of the whole database, and never publish what the scripts in
`experimental/` make.
