# The mode bar

Where the visitor is and what they can do there: a bar just above the [dock](dock.md). The code is in
`app/src/ui/modes/` (`ModeBar.tsx`: the bar; `EditBar.tsx`: Edit's; `preview/PreviewBar.tsx`: Preview's) and the
stage's mini dock in `route/RoutePanel.tsx`.

## In each mode

| Mode | The bar |
| --- | --- |
| **Navigation**, a hike open | the **mini dock**: favourite (the star), Share (or Copy link), Clone to My Hikes, Preview, Panorama; no name, no × (the panel has it) |
| **Edit** | "Edit", the tools, a hint, the way out |
| **Preview** | "Preview", the player, the way out |
| Navigation, Search, nothing open | no bar |

## Edit's bar

- **Undo** (Ctrl+Z), **Redo** (Ctrl+Shift+Z), **Reverse**, **Close the loop** (back to the start), **Clear all
  points**; each greyed while it can't act (Reverse with fewer than two points…).
- A new hike: **Save to My Hikes**; a saved one: **Done** (saved if changed). Both say "Give it a name first" until
  it has one.
- The **×**: a new hike's is Stop drawing (asking first when that loses work), a saved one's Cancel (back to it as
  saved).
- A **hint** beside the tools until there are two points: "Click the map to add points" ("Tap" on a touch screen).

## Preview's bar

- **Play / Pause**, **Speed** (1×, 2×, 4×, a click for the next), the **clock** and what's happening (on the train,
  "Hiking, 3.2 km of 12"), and a **scrubber** for the whole day, its parts marked (the rides, the walks, the hike,
  lunch). With reduced motion, no Play or Speed: the scrubber alone.
- The **×**: Leave the preview, the map put back as it was.

## Rules

- **The mode's own controls go here, never in the [dock](dock.md)**, nor in the panel's toolbar (which has just its ×).
- **Escape is the bar's ×** (unless typing in a field, and only once whatever is on top, a popover or a menu, has
  taken it).
- **Always one line** (Preview's scrubber aside, on a row of its own on a phone): when it doesn't fit, its texts go
  first, the hint, then a button's note ("Link copied"), then the mode's name; the icons stay.
- **Above the dock wherever the dock is**; on a phone with a webcam's or a place's sheet open (the dock stepped
  aside) it takes the bottom and the sheet goes above it. The mini dock steps aside while a dock popover is open.
- A button's name is its tooltip and what a screen reader says; icons only.
