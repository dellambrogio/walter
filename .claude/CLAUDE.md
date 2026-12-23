# Walter

## Data providers

- Keep `app/src/data_providers/` split by endpoint: one folder per service the app talks to (e.g. `sbb/` is
  transport.opendata.ch, `opentransportdata/` is Open Journey Planner on api.opentransportdata.swiss), even
  when two services serve the same kind of data. Never add a second endpoint's client to an existing folder.
- Each folder has its own `README.md`, `api.ts` (what the UI imports) and `types.ts`. A provider that needs
  another's types imports them from that folder; the UI imports each provider's `api.ts` directly.
- A new provider also gets a row in `doc/data-providers.md`.

## Test cases

- Add manual test cases in `qa/testcases/` only for:
  - a big new feature (a new capability, panel, layer group or flow), not for something small (a link, a
    label, a tweak to an existing behaviour);
  - a regression test after a bug is fixed, so it doesn't come back.
- Add them to the area's file (a new file for a new area), in the same form as the others (an id, what it
  needs, its steps, what should happen).

## TODO and planning notes

- The TODO list is in Linear (team Walter, https://linear.app/hey-walter/team/WAL/projects/all), the only one: the
  `linear` skill has its sections and how to post, plan and close an issue. It's private, as the repository is public:
  never copy its issues into a file that gets committed.
- Planned items are `Todo`, numbered in their section and with a priority; ideas for later are `Backlog`, with neither.
- When an item is done, set it to `Done` and add what it brings, in words for the people using Walter, to the
  Unreleased section of `doc/release-notes.md`. An item with nothing for them to see (a refactor, a deploy fix,
  research) needs no note.
- Other private planning notes (specs and plans) go in `.tmp/`, which is
  gitignored: never at the repo root or anywhere else that gets committed.

## Fog, snow, wind and clouds in the local app

- The local bundle's fog, snow depth, wind and clouds (`data/processed/static/fog/`, `snow/`, `wind/`, `clouds/`) aren't refreshed by
  anything local (only the deploy makes fresh ones for the site), and a forecast covers only ~33 hours. Before
  running or checking the app locally (`just dev`, a browser check, the fog, snow, wind or rain test cases), run `just
  fog`, `just snow`, `just wind` and `just clouds` if their files are older than today's runs (`just weather` runs
  all four and downloads the files they share once), so the local app has a forecast for
  tomorrow.

## QA results

- Results of QA runs (`just qa`, or test cases run by hand or by an agent: reports, notes, screenshots) go in
  `.test-runs/` (repo root, gitignored), never anywhere that gets committed: one folder per run,
  `<DATETIME>-<PLATFORM>/` (e.g. `2026-12-09T08-30-00-desktop/`, platform `desktop`, `mobile` or `all`), holding
  `report.md` and `report.html` with each case's pass / fail and its details. Each case's history is in the SQLite
  database `.test-runs/qa.db` (`just qa-status`; `just qa-ui` shows it all in the browser).
- The QA runs' bug list is `qa/BUGS.md`: private, so gitignored (the repository is public). Never commit it.
  "run the tests for 30 min" is the `qa` skill.

## After a deploy

- Once a deploy has gone through, delete the branches it brought into main, local and on GitHub: only those
  fully merged into `main` (`git branch --merged main`), never `main` itself or one with commits main hasn't.
