# Loading, empty and error states

What the screen says while it waits, when there's nothing, and when something can't be reached. The code is
`app/src/ui/dock/LoadingIndicator.tsx` and `app/src/ui/shared/loading.ts` (the indicator), and each element's own.

## The loading indicator

- **A small spinning ring in a circle of its own beside the search box**, while the app waits for its own downloads
  and workers (the stages, the forecasts, the fog's and the shadows' tiles, the map's first view), not the map's
  tiles after that.
- **Shown after 400 ms**, so quick work doesn't make it blink; it takes over from the page's own circle while the
  code loads.
- **Hover for what it's waiting for, a tap lists it**, in words a hiker understands ("Photos ×2"); outside the dock,
  so it never moves its icons.
- Work worth waiting for goes through `track()` with such a name.

## Loading

- **In place, small**: "Loading…" where the list or the panel will be, a spinner beside a section's title (Photos),
  the clock "--:--" in Preview, "…" for a count.
- **The last answer stays** while a new one is asked (the ways back, the stops for another day), rather than blinking
  empty.
- **A chip or layer still loading says so** and waits, greyed ("Loading the fog forecast…").

## Empty

- **Says why, and what to do**: "No hikes match. Try widening a filter.", "None in this part of the map. Zoom out or
  move the map.", "No favourites yet: open a hike and tap its star.", "No hikes yet. Draw one with New hike…",
  "This activity lists no hikes: its routes are on the map."
- **A forecast that doesn't cover the day** says so where it would be (the legend, a chip's tooltip, a day without
  bars in the calendar), never a blank.

## Errors

- **What the visitor can't do without says so**, plainly: "Could not load hikes", "Could not load the stage (…)",
  "The ground here could not be loaded."
- **What's extra just isn't there** when it can't be reached: a trail's status, a stage's text, photos, Mapillary,
  the line of a connection. No error, no empty frame; the rest works.
- **Storage blocked** (private browsing): the choice just isn't remembered; nothing breaks.

## Rules

- **Never a dead end**: an empty or failed state names the next step where there is one.
- **Never broken-looking**: no empty boxes, no spinners left turning, no raw errors.
- **Stay in place**: loading, empty and error take the place of what they stand for, so nothing jumps when it comes.
