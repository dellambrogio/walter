# Walter: manual test cases

Hand-run checks of the app in a browser, one file per area. The unit tests (`just test`) cover the filters,
deep links and data providers; these cover what only shows in the page.

| File | Area |
|---|---|
| [01-search-and-filters.md](01-search-and-filters.md) | Search box, filter chips, results list, sort, Map area only |
| [02-stage-panel.md](02-stage-panel.md) | A stage's panel: stats, profile, weather, connections, plan, photos, share |
| [03-dock-and-layers.md](03-dock-and-layers.md) | The dock: hiking day, base map, hikes, trails, My Hikes, services, places, resize |
| [04-map-panels.md](04-map-panels.md) | Things clicked on the map: webcams, places, closures, lifts, SAC huts, car sharing |
| [05-my-hikes.md](05-my-hikes.md) | Drawing, saving, opening, editing, sharing, exporting and deleting My Hikes |
| [06-settings-and-data.md](06-settings-and-data.md) | Settings: start station, lunch break, My Hikes import/export, Delete my data; About |
| [07-links-and-navigation.md](07-links-and-navigation.md) | URL hash, shared links, reload, Back, Escape, 2D/3D and zoom |
| [08-phone.md](08-phone.md) | Phone and touch: bottom sheets, keyboard, dock, safe areas |

## Setup

- Local: `just dev`, then http://localhost:5173/walter/. Live: https://dellambrogio.github.io/walter/.
- Desktop: a current Chrome or Firefox, window at least 1280 × 800.
- Phone: Android Chrome and iOS Safari, or the browser's device mode (360 × 740) for a first pass.
- A fresh profile, or Settings → Delete my data, unless a case says otherwise.
- Some cases need a start station (Settings → Start station, e.g. Bern) or a hiking day (dock → calendar).

## Format

Each case has an id (area prefix and number), what it needs first, the steps and what should happen.
Record a run by copying the file and adding `Pass` / `Fail: <what happened>` after each title.
