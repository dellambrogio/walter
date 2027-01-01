# Walter

The site is `web/`. The version before 1.0, `app/`, is only in git's history (up to 67fbdd0).

## Reading files (keep the context small)

- Search first (`grep -n`), then read only the lines needed (`sed -n`, Read with `offset` and `limit`), not whole files
  over ~300 lines. Never print whole: `web/src/ui/App.tsx`, `web/src/ui/map/MapView.tsx`, `doc/release-notes-archive.md`,
  a big `qa/testcases/` file. Of `doc/release-notes.md`, the Unreleased section is enough.
- Styles are in `web/src/ui/styles/`, a file per area: `web/src/ui/App.css` lists them, in the order they apply. Open only
  the area's.
- Cut long command output (`| tail`, `| head`, `cut -c1-200`), the QA runner's excepted (the `qa` skill). Don't read again
  what is already in the conversation.
- Screenshots: only when the look matters, one per thing checked, small (a crop or a phone's size); for the rest, read the
  page's text or state.

## Test cases

- Add manual test cases in `qa/testcases/` only for:
  - a big new feature (a new capability, panel, layer group or flow), not for something small (a link, a
    label, a tweak to an existing behaviour);
  - a regression test after a bug is fixed, so it doesn't come back.
- Add them to the area's file (a new file for a new area), in the same form as the others (an id, what it
  needs, its steps, what should happen).

## TODO and planning notes

- The TODO list is in Linear (team Walter, https://linear.app/wolfi-research/team/WAL/all), the only one: the
  `linear` skill has its areas and how to post, plan and close an issue. It's private, as the repository is public:
  never copy its issues into a file that gets committed.
- Planned items are `Todo`, numbered in their area and with a priority; ideas for later are `Backlog`, with neither.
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
  all four and `just forecast`, the local forecast per day and hour (`forecast/`), and downloads the files they share once), so the local app has a forecast for
  tomorrow.

## QA results

- Results of QA runs (`just qa`, or test cases run by hand or by an agent: reports, notes, screenshots) go in
  `qa/.runs/` (gitignored), never anywhere that gets committed: one folder per run,
  `<DATETIME>-<PLATFORM>/` (e.g. `2026-12-09T08-30-00-desktop/`, platform `desktop`, `mobile` or `all`), holding
  `report.md` and `report.html` with each case's pass / fail and its details. Each case's history is in the SQLite
  database `qa/.runs/qa.db` (`just qa-status`; `just qa-ui` shows it all in the browser).
- The QA runs' bug list is `qa/BUGS.md`: private, so gitignored (the repository is public). Never commit it.
  "run the tests for 30 min" is the `qa` skill.
