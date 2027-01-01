# Walter: performance

- `runner/`: `run.mjs` measures (`just perf`; what and how is at its top); `metrics.mjs` has the scenarios, the
  numbers and how two runs compare; `journeys.mjs` the taps of those that go through the page; `store.mjs` keeps the results (SQLite, `node:sqlite`). Their tests run with
  `just test`.
- `ui/`: the results in the browser (`just perf-ui`, http://127.0.0.1:8096/, read only).

It measures `web/`; the local runs up to 31 Dec 2026 measured `app/`, the version before 1.0, so don't compare across that day.
Until that day's evening the Welcome was open over the map in the scenarios without a route: from then on it's closed.

The scenarios are the map in 2D and 3D, with the weather, a route, the Flyover, and the way through the rest of the site:
`hikes-list` (a search, a filter, the list scrolled), `hike-card` (a hike opened from it, its details scrolled) and `plan`
(its suggested hikes, one planned for tomorrow up to Go?, without trains, as the timetable's answers aren't ours to measure).
In these `Moving` is the page scrolling, and `Slowest answer` how long the slowest tap or key took to show something.
A change to a button they tap needs a change in `journeys.mjs`.

The results are in `.runs/` here (gitignored): the database `perf.db`, and a folder per run with its `report.md` and
its traces.

```bash
just perf                              # this checkout, desktop, each scenario 3 times
just perf mobile --runs 5              # a mid-range phone, 5 times
just perf hiking-3d-weather --trace    # one scenario, and a trace of it
just perf-ui
```

A run compares with the last finished one of the same target, platform and GPU that measured the same scenarios (or
the most of them). A
change under 5 % is taken as noise. Every measurement is kept, not only the median: a run's page shows the least and
the most, so a change smaller than that spread says little. The machine should be otherwise idle: a run waits for QA
(`just qa`) to end, up to 10 minutes, and its report names the measurements still taken beside it.

## Traces

The numbers say that something got slower, a trace says why. `--trace` runs each scenario once more, uncounted (tracing
slows it down), and records it. A run's page opens it in [Perfetto](https://ui.perfetto.dev), which reads it in the
browser without uploading it; Chrome's Performance panel opens the same file.
