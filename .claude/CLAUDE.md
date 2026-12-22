# Walter

## Data providers

- Keep `app/src/data_providers/` split by endpoint: one folder per service the app talks to (e.g. `sbb/` is
  transport.opendata.ch, `opentransportdata/` is Open Journey Planner on api.opentransportdata.swiss), even
  when two services serve the same kind of data. Never add a second endpoint's client to an existing folder.
- Each folder has its own `README.md`, `api.ts` (what the UI imports) and `types.ts`. A provider that needs
  another's types imports them from that folder; the UI imports each provider's `api.ts` directly.
- A new provider also gets a row in `app/src/data_providers/README.md`.

## Test cases

- Add manual test cases in `testcases/` only for:
  - a big new feature (a new capability, panel, layer group or flow), not for something small (a link, a
    label, a tweak to an existing behaviour);
  - a regression test after a bug is fixed, so it doesn't come back.
- Add them to the area's file (a new file for a new area), in the same form as the others (an id, what it
  needs, its steps, what should happen).

## TODO and planning notes

- The TODO list is `doc/TODO.md`, the only one (no GitHub project, no issues). It's gitignored, as the repository is
  public: never commit it.
- Items are grouped under lettered headings (`## A. Deploy and operations`) and numbered in their group, with a
  priority before the number (`- [ ] P1 A.1 …`: P0 now, broken or due within days; P1 next; P2 later), one item
  per line, sorted by priority within the group. A new item gets the next number in its group and goes after the
  last one of its priority; numbers aren't reused or shifted.
- Ideas for later that aren't planned are in its last section, `## Future`, by area, with no number and no priority:
  one that gets planned moves up to its group and gets both.
- When an item is done, delete it from the TODO (no ticked items, no Done group) and add what it brings, in
  words for the people using Walter, to the Unreleased section of `doc/RELEASE_NOTES.md`. An item
  with nothing for them to see (a refactor, a deploy fix, research) just goes.
- Other private planning notes (`BUGS.md`, the QA runs' bug list; specs and plans) go in `.tmp/`, which is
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
  `report.md` and `report.html` with each case's pass / fail and its details. Each case's history is in
  `.test-runs/history.json` (`just qa-status`); "run the tests for 30 min" is the `qa` skill.

## After a deploy

- Once a deploy has gone through, delete the branches it brought into main, local and on GitHub: only those
  fully merged into `main` (`git branch --merged main`), never `main` itself or one with commits main hasn't.
