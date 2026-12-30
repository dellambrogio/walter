# The mode bar

What the visitor can do where they are: the open panel's **mini dock** and Edit's bar just below their [panel](panel.md). The code is in
`app/src/ui/modes/` (`ModeBar.tsx`: the bar; `EditBar.tsx`: Edit's) and the
stage's mini dock in `route/RoutePanel.tsx` (each panel has its own).

## In each mode

| Mode | The bar |
| --- | --- |
| **Navigation**, a webcam or a place open | its **mini dock**: a webcam's Full screen (its page is linked in the panel); a viewpoint's Full screen (its links are in the panel too); a place's Website (none of these: no mini dock; Wikipedia is linked in the panel's text, OpenStreetMap in the panel's credit) |
| **Navigation**, a hike open | the **mini dock**: a stage's favourite (the star), Hiked (the tick), then Flyover, Share (or Copy link), in this order; a cycling, mountain bike or skating route's or stage's the same, the tick saying Ridden (Skated); one of My Hikes' in the same order: Edit, Hiked, GPX, then Flyover, Share, Delete; a trail's Share, Flyover and Panorama (only a trail has it); a cycling, mountain bike or skating route's or stage's Flyover, Share (the whole of a route in stages only Share: days long, each stage has its own); no name, no × (the panel has it) |
| **Edit** | the tools, each with its text; no name, no × (the panel has it) |
| **Preview** | the Flyover's own, over the whole window (below) |
| Navigation, Search, nothing open | no bar |

## The mini dock

- **Just below its panel and exactly as wide**, following its height (folded, resized); on a phone under the sheet,
  above the dock. Under the Panorama while that covers the hike's panel.
- **Every button and link is an icon with its text below** (Favourite, Share, Website ↗…), always shown, sharing
  the width; Edit's bar the same. A new one gets both, the text a word or two.
- **Flyover stands out by its icon's animation**, its colours as the others': a paper plane over a mountain ridge: every 5 seconds the ridge draws itself and the plane flies over it, then it rests (still with reduced motion); in every hike's mini dock; the only one that does.
- **At most 5 on a row**: 6 or more go on two rows, as even as they go (3 + 3, 4 + 3, 4 + 4), in a grid, the columns lined up; Edit's bar the same.
- Every panel with actions or links of its own has one; a closure (each has its own links) and a centre (no actions)
  don't.

## Edit's bar

- **Just below the hike's panel and as wide**, like the mini dock it takes the place of; on a phone under the sheet,
  above the dock.
- **Undo** (Ctrl+Z), **Redo** (Ctrl+Shift+Z), **Reverse**, **Close the loop** (back to the start), **Clear all
  points**; each greyed while it can't act (Reverse with fewer than two points…).
- A new hike: **Save to My Hikes**; a saved one: **Done** (saved if changed). Both say "Give it a name first" until
  it has one.
- **No name, no × and no hint**: the panel says it's editing and how to add points, and its × leaves (asking first
  when that loses work). **Escape** leaves a new hike the same way; a saved one it puts back as saved.

## The Flyover

The mode Preview is the **Flyover** (`modes/flyover/`): the
route is flown along in 3D (CesiumJS, over swisstopo's terrain and aerial photos).

- **Over the whole window**, as a viewpoint full screen: the route's name top left, the **×** top right. ×, Escape and Back
  return to the hike's panel, the map as it was.
- **Its bar** at the bottom: Play / Pause, Speed, **Video**, a scrubber along the route, the km done and, at the far right and bigger, the clock, and on a
  row below what's shown, each a button, dark red (`--main`) while pressed in: **Light**, **Shadows**, **Fog**, **Clouds**, **Rain & snowfall**, **Snow** (all on at first; the last four, each greyed out on a day without a forecast), **Buildings** and **Trees** (both off at first). It starts by itself once the first view is loaded; with reduced motion, the scrubber alone.
- **The clock** runs from the hike's planned start (09:00 without a plan), slower uphill (on a cycling, mountain bike or skating route at that pace, from 09:00), with a rest for lunch, when a label above the walker says so with its times ("Lunch break 12:05–12:50"); the light, the
  sky and the mountains' shadows follow it, on the hiking day. Without **Light**: plain daylight whatever the time.
- **The weather** is the hiking day's forecast, each with its switch: **Fog**, hour by hour, the sea of fog, a haze and no sun when in
  it; **Clouds**, hour by hour, the clouds at their forecast heights, thinner near the camera so they never hide the way, and a grey sky without sun under the overcast; **Rain & snowfall**, drops and flakes around the camera, as many as is forecast at the walker, still while paused; **Snow**, the snow lying. In the fog the way stays readable: it's thinner than a real one.
- **A likely thunderstorm** stands out: a label above the walker, "Thunderstorm likely", while they're in an area the forecast marks,
  even with **Clouds** off, as it's a warning (under the lunch break's label when it's both). Under **Clouds**: darker, heavier clouds over those areas, seen from afar, and now and then a soft glow
  in them, seconds apart and never with reduced motion. The forecast has no lightning strikes, so no bolts, and the wording stays "likely".
- **Video** makes an MP4 of the whole flight, a minute at most, with what's shown at that moment, and downloads it by itself; the
  name, the clock, the labels and the data's credits are in the picture. Meanwhile the bar is its progress and the time left, with **Cancel** (Escape too: the first
  leaves the video, the next the Flyover); then **Download again** and **Back to the flyover**, at the moment it was. Greyed out, with why, in a browser that can't make one.
- The route alone: no rides, no other layers of the map.

### On a phone

A phone (up to 720 px wide, or a touch screen on its side) has the Flyover too, lighter so that it runs smoothly:

- **The scene** is drawn coarser (terrain, photos, shadows, snow), from the same path.
- **Its bar**: the scrubber on a row of its own, then Play / Pause, Speed, the km, the clock and **Layers**, which unfolds what's
  shown: **Light**, **Shadows** and **Snow** on at first; **Fog**, **Clouds** and **Rain & snowfall** off. No **Buildings**, **Trees** or **Video**.
- There's no 2D preview any more: where the 3D can't be shown, it says so and × goes back.

## Rules

- **The mode's own controls go here, never in the [dock](dock.md)**, nor in the panel's toolbar (which has just its ×).
- **Escape leaves the mode**, like the Flyover's × (unless typing in a field, and only once whatever is on top, a popover or a menu, has
  taken it).
- **One row up to 5 buttons, two above**; a text never wraps: one too long for its button is
  cut with an ellipsis.
- **On a phone above the dock wherever the dock is**; the sheet goes above it. There the mini dock steps
  aside while a dock popover is open.
- A button's name is its tooltip and what a screen reader says; the text below the icon is its
  short form.
