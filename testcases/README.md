# Walter: manual test cases

Hand-run checks of the app in a browser, one file per area. The unit tests (`just test`) cover the filters,
deep links and data providers; these cover what only shows in the page.

| File | Area |
|---|---|
| [01-search-and-filters.md](01-search-and-filters.md) | Search box, filter chips, results list, sort, Map area only |
| [02-stage-panel.md](02-stage-panel.md) | A stage's panel: stats, profile, weather, connections, plan, photos, share |
| [03-dock-and-layers.md](03-dock-and-layers.md) | The dock: hiking day, base map, hikes, trails, My Hikes, weather & views, getting there, places, accommodation, resize |
| [04-map-panels.md](04-map-panels.md) | Things clicked on the map: webcams, places, closures, lifts, SAC huts, car sharing |
| [05-my-hikes.md](05-my-hikes.md) | Drawing, saving, opening, editing, sharing, exporting and deleting My Hikes |
| [06-settings-and-data.md](06-settings-and-data.md) | Settings: start station, lunch break, My Hikes import/export, Delete my data; About; the first visit's Welcome |
| [07-links-and-navigation.md](07-links-and-navigation.md) | URL hash, shared links, reload, Back, Escape, 2D/3D and zoom |
| [08-phone.md](08-phone.md) | Phone and touch: bottom sheets, keyboard, dock, safe areas |
| [09-modes.md](09-modes.md) | Modes: your own, copied from Hiking or Winter hiking; their folders, items, drag and drop |
| [10-look-at.md](10-look-at.md) | Look at: the view from a point with the peaks' names; picking, turning, Move, Back |
| [11-fog.md](11-fog.md) | Fog: the sea of fog in 2D and 3D, its day and note |
| [12-favourites.md](12-favourites.md) | Favourites: starring a stage, the ★ in the results, the gold outline, the Favourites chip |
| [13-winter-trails.md](13-winter-trails.md) | Snow sports: ski trails and sledge runs listed and filtered, their panel, links |

## Setup

- Local: `just dev`, then http://localhost:5173/walter/. Live: https://dellambrogio.github.io/walter/.
- Desktop: a current Chrome or Firefox, window at least 1280 × 800.
- Phone: Android Chrome and iOS Safari, or the browser's device mode (360 × 740) for a first pass.
- A fresh profile, or Settings → Delete my data, unless a case says otherwise.
- Some cases need a start station (dock → ☰ App menu → Settings → Start station, e.g. Bern) or a hiking day (dock → calendar).

## Run by AI

```
just qa [desktop|mobile|all] [name] [--html]
```

For example:

```
just qa                        # every case, desktop and mobile
just qa mobile                 # every case on the phone
just qa desktop SF-01          # one case
just qa desktop SF-01 --html   # one case, the report opened in the browser
just qa all SF                 # one area: search and filters, both targets
just qa desktop "back closes"  # by words of the title (LN-05)
just qa mobile MH --html       # My Hikes on the phone, the report opened in the browser
just qa --html                 # every case, both targets, the report opened in the browser
QA_DRY=1 just qa mobile PH     # list what would run, without running it
QA_JOBS=6 QA_BUDGET=1 just qa  # six agents at a time, at most $1 a case
QA_URL=https://dellambrogio.github.io/walter/ just qa desktop LN  # against the live site
```

Each case goes to its own AI agent: a headless Claude Code (`claude -p`) or Antigravity (`agy -p`) — picked
automatically from who is calling it (`ANTIGRAVITY_AGENT` → `agy`, otherwise `claude`, overridable with `QA_AGENT`) —
that reads the case, does the steps in a browser, checks the Expected and ends with `PASS`, `FAIL: <what differed>` or
`SKIP: <why>`.

- **target**: `desktop` (1280 × 800), `mobile` (360 × 740) or `all` (both, the default). 08 runs on mobile only.
- **name**: a case (`SF-01`), an area (`SF`) or words of a title (`"back closes"`); left out, all cases run.
- **The browser**: the agent drives a headless Chrome through the [Chrome DevTools MCP
  server](https://github.com/ChromeDevTools/chrome-devtools-mcp) (`npx chrome-devtools-mcp --headless --isolated
  --viewport=…`), its only tools: navigate, click, type, press keys, screenshots and snapshots of the page,
  evaluate script. `--isolated` gives each agent a fresh profile (no settings, no saved hikes), so cases run side by
  side without touching each other.
- **The map** is a canvas: the agent finds stage lines, webcams, huts… through the MapLibre map, which dev builds
  put at `window.__walterMap` (`queryRenderedFeatures`, then `project` to the pixel to click).
- **Needs**: the `claude` or `agy` CLI logged in, Google Chrome, Node (npx fetches the MCP server). The dev server is
  started when it isn't running.
- **Reports**: each run gets a folder, `.test-runs/<time>-<target>/` (gitignored), with `report.md` (a table of
  the verdicts, then each agent's account) and `report.html` (below); the exit code is 1 when a case fails.
- **Settings**: `QA_AGENT` (`claude` or `agy`); `QA_DRY=1` lists the cases without running them; `QA_JOBS` agents at a
  time (3); `QA_BUDGET` dollars at most per case (`claude` only); `QA_URL` another address (e.g. the live site:
  a production build, so without `window.__walterMap`, and cases that pick things on the map are harder).

### The HTML report

Every run writes it, `.test-runs/<time>-<target>/report.html`, next to `report.md`; its folder is printed at the
end. Add `--html` at the end of any `just qa` command to open it in the browser (`xdg-open`) when the run is over.
It shows:

- the tally: passes, failures, skips, errors;
- buttons to show only one of them;
- a row per case: verdict, target, id, title, the agent's one-line note and how long it took. A row opens to the
  case as written here and the agent's account of the run; failures and errors are open from the start.

The page comes from a run: `QA_DRY=1` with `--html` only says that one would open.

The runner is `tools/qa/run.mjs`.

## Format

Each case has an id (area prefix and number), what it needs first, the steps and what should happen.
Record a run by copying the file and adding `Pass` / `Fail: <what happened>` after each title.
