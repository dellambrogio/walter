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

- The TODO list is `.tmp/TODO.md`, next to the other private planning notes (`bugs.md`, `plan.md`). `.tmp/` is
  gitignored: never put the TODO (or any planning note) at the repo root or anywhere else that gets committed.
- Tick an item (`- [x]`) when it's done; keep the open ones at the top.
