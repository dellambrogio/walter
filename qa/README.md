# Walter: QA

- `testcases/`: the test cases, one file per area (below).
- `runner/`: `run.mjs` runs them with AI agents (`just qa`, `just qa-status`); `store.mjs` reads and writes the
  results (SQLite, `node:sqlite`), `verdict.mjs` reads an agent's answer; their tests run with `just test`.
- `ui/`: the results in the browser (`just qa-ui`, below).

The results themselves are in `.runs/` here (gitignored): the database `qa.db`, and a folder per run.
The bugs found are in `BUGS.md` here, gitignored too: it's private, as the repository is public.

## The test cases

Hand-run checks of the app in a browser, one file per area. The unit tests (`just test`) cover the filters,
deep links and data providers; these cover what only shows in the page.

| File | Area |
|---|---|
| [01-search-and-filters.md](testcases/01-search-and-filters.md) | The page Hikes: search, places, filters, presets, cantons, sort, rows or cards |
| [02-hike-card-and-plan.md](testcases/02-hike-card-and-plan.md) | A hike's card (swap, share, status) and Plan: the day, the trains, Check, Ready, the suggested hikes; rides and ski trails too |
| [03-layers.md](testcases/03-layers.md) | The menu, Layers with More layers and the Legend, and what the layers draw |
| [04-map-panels.md](testcases/04-map-panels.md) | Things clicked on the map: webcams, places, closures, lifts, SAC huts, car sharing, viewpoints |
| [05-my-hikes.md](testcases/05-my-hikes.md) | Drawing, saving, opening, editing, sharing, planning, exporting and deleting My Hikes |
| [06-settings-and-data.md](testcases/06-settings-and-data.md) | The menu's pages: Settings, About, Data (import, export, Reset), feedback; the first visit, the season's offer |
| [07-links-and-navigation.md](testcases/07-links-and-navigation.md) | URL hash, shared links, reload, Back, 2D/3D, North up and zoom |
| [08-phone.md](testcases/08-phone.md) | Phone and touch: the cards and sheets with their handle, Back, keyboard, safe areas |
| [09-activities.md](testcases/09-activities.md) | Hiking, Winter hiking, Cycling (its routes) and Cross-country skiing: what each has, switching |
| [10-wide-window.md](testcases/10-wide-window.md) | The column beside the map, and from wide to narrow |
| [11-fog.md](testcases/11-fog.md) | Fog: the sea of fog in 2D and 3D, its day |
| [12-favourites.md](testcases/12-favourites.md) | Favourites: in the list, on the map, the filter |
| [13-winter-trails.md](testcases/13-winter-trails.md) | Ski trails listed and filtered, their card, links |
| [14-xc-skiing.md](testcases/14-xc-skiing.md) | Cross-country skiing: the wind, the gusts filter, centres, ski rental, SchweizMobil routes |
| [15-flyover.md](testcases/15-flyover.md) | Fly along it: a route's day in 3D, its light and weather, the video, its links and Back |
| [16-panorama.md](testcases/16-panorama.md) | Panorama: the view from a point (a ski trail's card) or a viewpoint; picking, turning, moving, closing |
| [17-clouds.md](testcases/17-clouds.md) | Clouds in 2D and 3D, the weather symbols, their hour |
| [18-sun.md](testcases/18-sun.md) | Sun: where the forecast has sun (between the clouds, above the fog), its hour |
| [19-done.md](testcases/19-done.md) | Hiked and ridden: the mark, the Hide hiked filter, Export and Import |
| [20-conditions.md](testcases/20-conditions.md) | Conditions: finding a hike by the weather; snow, fresh snow, avalanches, the shadows |

## Setup

- Local, always: `just dev`, then http://localhost:5180/ (never the live site): `web/`, Walter as it's online.
- Desktop: a current Chrome or Firefox, window at least 1280 × 800.
- Phone: Android Chrome and iOS Safari, or the browser's device mode (360 × 740) for a first pass.
- A fresh profile, or Walter's logo → Data → Your data → Reset Walter, unless a case says otherwise. Close the Welcome with Skip.
- The menu is under Walter's logo. On a phone the pages are the tabs at the bottom, and a card's or sheet's handle closes it (a wide window has a ×). "Whole": the hike's card with its Details.
- A layer in a link counts only beside a base map: `#activity=hiking&base=light&ov=webcams`.
- Unless a case says otherwise, start in Hiking (`#activity=hiking`): from December to February Walter opens in Winter hiking.
- Some cases need a start station (Walter's logo → Settings → Start station, e.g. Bern) and a fresh forecast (`just weather`).

## Run by AI

```
just qa [desktop|mobile|all] [name] [--for 30m] [--html]
just qa-status [desktop|mobile|all] [name]
just qa-ui [--port 8098]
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
just qa desktop                # every desktop case, regressions first, then new cases, then the least recently run
just qa desktop --for 30m      # the same for half an hour at most
just qa all MH --for 1h        # an hour of My Hikes, both targets, by the same priority
just qa-status                 # each case's last verdict, regressions first
QA_DRY=1 just qa mobile PH     # list what would run, without running it
QA_DRY=1 just qa --for 30m     # the order a 30-minute run would take, and why
QA_JOBS=6 QA_BUDGET=1 just qa  # six agents at a time, at most $1 a case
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
- **The order**: by priority: recent regressions (the last run FAIL or ERROR, newest first), then new or changed
  ones (never run, or their text changed since their last run), then the least recently run. Without `--for`
  all of them run.
- **--for** (`30m`, `1h`, `1h30m`, `45`: minutes): a time budget. A case starts only if it fits in the time left,
  judging by its last run (4 min if it has none); at the limit the agents still running are stopped, and their
  cases count as not run.
- **Results**: each goes to the SQLite database `qa/.runs/qa.db` (gitignored) as soon as it's in, with the agent's
  account and the hash of the case's text, so an edited case counts as new; the last 20 say where a case stands. If
  an agent hits the LLM's quota or rate limit, its verdict is `QUOTA` (not `FAIL` or `ERROR`), no new cases start,
  and it doesn't count for the case. `just qa-status` prints it: regressions, new, OK, skipped.
- **The database**: `runs` (one row per run), `results` (one per case run: `run_id`, `case_id`, `target`, `verdict`,
  `note`, `seconds`, `at`, `account`, `hash`: null when it's only a report's, by hand, and doesn't count) and `queue`
  (what a run still has to do). It was made from `history.json` (no longer written) and the reports of before; a
  folder with a `report.md` put in `qa/.runs/` by hand is read into it too. For example:
  `sqlite3 qa/.runs/qa.db "SELECT case_id, target, count(*) FROM results WHERE verdict = 'FAIL' GROUP BY 1, 2 ORDER BY 3 DESC"`.
- **Bugs**: a `FAIL` also goes into the private bug list, `qa/BUGS.md` (gitignored), as soon as it's in: one line
  per case and target (`- QA DL-15 [desktop] …`, the day, the run's report and what differed), which replaces that
  case's line from an earlier run. Delete the line once the bug is fixed.
- **Reports**: each run gets a folder, `qa/.runs/<time>-<target>/` (gitignored), with `report.md` (a table of
  the verdicts, then each agent's account) and `report.html` (below); the exit code is 1 when a case fails.
- **Settings**: `QA_AGENT` (`claude` or `agy`); `QA_MODEL` (`sonnet` for `claude`, CLI default for `agy`); `QA_EFFORT`
  (`low` by default: `none`, `low`, `medium`, `high`, `xhigh`, `max`); `QA_DRY=1` lists the cases without running them;
  `QA_JOBS` agents at a time (1); `QA_BUDGET` dollars at most per case (`claude` only); `QA_URL` another local address
  (the default is the dev server; QA never runs against the live site).

### Backends: `claude` and `agy`

The runner supports both backends and picks one automatically (`ANTIGRAVITY_AGENT` set → `agy`, otherwise `claude`, overridable with `QA_AGENT`). Both run one isolated subprocess per case/target in a temporary directory and process group with the same headless `npx -y chrome-devtools-mcp@latest --headless --isolated …` setup, and both share the same `PASS` / `FAIL: …` / `SKIP: …` verdict contract and `QUOTA` detection in `runner/verdict.mjs`.

| | `claude` | `agy` |
|---|---|---|
| Executable | `claude` | `$ANTIGRAVITY_AGENTAPI_EXE` or `agy` |
| MCP setup | `--mcp-config <tmp>/mcp.json --strict-mcp-config` | `<tmp>/.agents/plugins/chrome-devtools/{plugin.json,mcp_config.json}` |
| Isolation & permissions | `--tools ""`, `--allowedTools mcp__chrome-devtools`, `--system-prompt …`, `--setting-sources ""`, `--disable-slash-commands`, `--no-session-persistence` | `--disable-slash-commands`, `--dangerously-skip-permissions` |
| Default model (`QA_MODEL`) | `sonnet` | CLI default (empty; recorded as `default`) |
| Default effort (`QA_EFFORT`) | `low` | `low` |
| Cost & cap (`QA_BUDGET`) | Reports API-equivalent USD (`total_cost_usd`) and token usage per case; cap with `--max-budget-usd` | Not reported by CLI (uses Antigravity quota); no dollar cap |
| Output parsing (`verdict.mjs`) | Reads JSON `result`, `is_error`, `api_error_status`, `usage`, `total_cost_usd` | Reads JSON `response` / `error` and `AGY_ERROR: {...}` payloads |

Each run prints and stores the explicit backend, model, and effort (`<backend>/<model>/<effort>`). In `just qa-ui` (**Walter QA**), the **Runs** table splits these into **Backend**, **Model**, and **Effort** columns alongside **Tokens** and **Cost** (showing actual API-equivalent USD when reported, `≤$X/case` when `QA_BUDGET` is set, or `–` when not reported). Note that existing runs imported from before usage tracking have no stored token or cost values.

### The results in the browser

`just qa-ui` opens http://127.0.0.1:8097/ (this machine only, read only; it refreshes itself):

- **Overview**: how many cases pass, fail or aren't known on each target; what **broke** (passed before, fails now)
  and since when, what never passed, what goes back and forth; the count by area; a run going on, as it goes.
- **Cases**: every case and target, by state, target, area or words, with its last runs. A case opens to its text,
  the command that runs it, and each run's verdict with the agent's account.
- **Runs**: every run, the older ones and those by hand included (read from their folder's `report.md`),
  with its results, pictures and what didn't run. A run stopped halfway shows as `interrupted`, with what it did.

### A run's HTML report

Every run writes it, `qa/.runs/<time>-<target>/report.html`, next to `report.md`; its folder is printed at the
end. Add `--html` at the end of any `just qa` command to open it in the browser (`xdg-open`) when the run is over.
It shows:

- the tally: passes, failures, skips, errors;
- buttons to show only one of them;
- a row per case: verdict, target, id, title, the agent's one-line note and how long it took. A row opens to the
  case as written here and the agent's account of the run; failures and errors are open from the start.

The page comes from a run: `QA_DRY=1` with `--html` only says that one would open.

## Format

Each case has an id (area prefix and number), what it needs first, the steps and what should happen.
Record a run by copying the file and adding `Pass` / `Fail: <what happened>` after each title.
