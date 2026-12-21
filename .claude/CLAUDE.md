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

- The TODO list is the private GitHub project **Walter**, https://github.com/users/dellambrogio/projects/1, shared
  with Isabella (`gh project item-list 1 --owner dellambrogio --limit 200 --format json`; `gh` needs the `project`
  scope; how to add and change items: the `dev` skill). Never keep a second list in a file.
- **Status**: Future (ideas for later that aren't planned), Todo, In Progress, Done. **Priority**: P0 now, broken or
  due within days; P1 next; P2 later. **Area**: the lettered groups (`A. Deploy and operations`).
- A planned item's title starts with its number in its area (`B.4 …`), a short title, the details in the
  description. A new item gets the next number in its area; numbers aren't reused or shifted. A Future item has no
  number and no priority: it gets both when it's planned and moves to Todo.
- The items are drafts, private to the project. Never turn one into an issue unless asked: the repository is public,
  so its issues are too.
- When an item is done, set its status to Done and add what it brings, in words for the people using Walter, to the
  Unreleased section of `doc/RELEASE_NOTES.md`. One with nothing for them to see (a refactor, a deploy fix, research)
  only gets the status.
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
