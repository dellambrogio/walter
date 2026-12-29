# Loading, empty and error states

What the screen says while it waits, when there's nothing, and when something can't be reached. The code is
`app/src/ui/dock/LoadingIndicator.tsx` and `app/src/ui/shared/loading.ts` (the indicator), and each element's own.

## The loading indicator

- **A red line running under the dock**, in the gap to the window's edge, while the app waits for its own downloads
  and workers: everything it fetches (the stages, the forecasts, photos, connections…), the fog's and the shadows'
  tiles, the map's first view, and the tiles of the hikes and of the layers switched on (closures, wildlife areas…),
  also as the map moves. Not the base map's tiles after its first view, nor a picture with its own place to load in.
- **It runs, never fills**, as how much is left isn't known. With reduced motion the whole line pulses slowly.
- **Shown after 400 ms**, so quick work doesn't make it blink; done, it fades out. The start has the splash.
- **Hover for what it's waiting for, a click lists it** above the dock, in words a hiker understands ("Photos ×2"). It
  never moves the dock's icons, and isn't there where the dock steps aside.
- Every download goes through `track()` with such a name, until its answer is read to the end (`askJson`, `getJson` do
  both); a layer's map tiles through `trackSources` (`app/src/ui/map/mapLoading.ts`).

## The start

- **A splash**, Walter's mark and name in the middle (`app/index.html`), in one of the logo's seven colours at random,
  on a black screen, until the map's first view is whole: base
  map, layers and, in 3D, the heights, all at once and never in pieces. A **progress line** above the logo, a mountain skyline, turns red from the left with each step
  reached (the code, the base map's style, the layers, the first view: `app/src/ui/shared/splash.ts`). After 6 s the map shows as it is.
- **The search and the dock work meanwhile**: clicks go through the splash. The map buttons wait for the map.

## Loading

- **In place, small**: "Loading…" where the list or the panel will be, a spinner beside a section's title (Photos),
  "…" for a count.
- **The last answer stays** while a new one is asked (the ways back, the stops for another day), rather than blinking
  empty.
- **A chip or layer still loading says so** and waits, greyed ("Loading the fog forecast…").

## Empty

- **Says why, and what to do**: "No hikes match. Try widening a filter.", "None in this part of the map. Zoom out or
  move the map.", "No favourites yet: open a hike and tap its star.", "No hikes yet. Draw one with New hike…",
  "This activity lists no hikes: its routes are on the map."
- **A forecast that doesn't cover the day** says so where it would be (the legend, a filter's row, a day without
  bars in the calendar), never a blank.

## Errors

- **What the visitor can't do without says so**, plainly: "Could not load hikes", "Could not load the stage (…)",
  "The ground here could not be loaded."
- **What's extra just isn't there** when it can't be reached: a trail's status, a stage's text, photos, Mapillary,
  the line of a connection. No error, no empty frame; the rest works.
- **The app itself failing** shows "Something went wrong", never a blank page (`shared/CrashScreen.tsx`): **Reload**, or **Start from the map**, without what the link opened.
- **Storage blocked** (private browsing): the choice just isn't remembered; nothing breaks.

## Rules

- **Never a dead end**: an empty or failed state names the next step where there is one.
- **Never broken-looking**: no empty boxes, no spinners left turning, no raw errors.
- **Stay in place**: loading, empty and error take the place of what they stand for, so nothing jumps when it comes.
