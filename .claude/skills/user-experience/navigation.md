# Map view and the compass

Moving the map itself: which way is north, flat or 3D, closer or farther, still or moving. The code is
`app/src/ui/map/MapControls.tsx` (`MapViewMenu`, `Compass`).

## Map view and its popover

- **The [dock](dock.md)'s last icon** (four arrows on slate, `Map view`), never faded, with no dot. A click opens its
  popover, like the dock's others: a click outside, the icon again or Escape (only the popover, not a panel behind it)
  closes it.
- **A pick closes it** (3D terrain, Animate map, North up); only the zoom leaves it open, to go more than a step.

| Row | What it does | Notes |
| --- | --- | --- |
| **3D terrain** (a mountain) | a switch: the 3D terrain on or off | tilt in 3D with a right-drag or Ctrl+drag |
| **Animate map** (a folded map with a small ▶) | a switch: what moves on the map, the vehicles, hikers and lifts, the clouds drifting, the rain and snow | the Settings' Animate map at hand; the ▶ is a small sign on the map, never a ▶ / ⏸ button of its own (that Play is Time's, in the [dock](dock.md)); not shown when the system asks for reduced motion |
| **North up** (the compass's needle) | north up and no tilt again (`easeTo` bearing 0, pitch 0) | |
| **Zoom in**, **Zoom out** (+ and −) | a step closer or farther, a row each | not on a touch screen (two fingers zoom) |

- **The compass** (a needle, red to the north) is a round button of its own, bottom right, **only while the map is turned**: it says north
  isn't up, turns with the map, and a click is North up.

## Rules

- With a hike's, a trail's, a centre's or a closure's panel open in a wide window, it's just left of the panel ([panel.md](panel.md)).
- **The compass a finger wide** on a touch screen; its name on hover and for a screen reader.
- **Beside an open panel** in a window 1180 to 1379 px wide, it sits just above the dock's level, as the dock would reach it.
- **Not modes**: they act in any mode and change nothing else on the screen ([mode.md](mode.md)). The map's limits
  hold whatever they do (zoom 6 to 18).
- **What the map does, not what's on it**: a row here moves or shows the map; layers go in the Layers drawer or the
  [dock](dock.md), a mode's controls in the mode bar.
- **Animate map is the visitor's choice**, kept in this browser like the setting: off, the map stands still. What
  it moves is chosen in the Layers drawer's Animation section ([layers.md](layers.md)).

## On a phone

- The compass above the dock, on the right, or above what's open there; it steps aside for a hike's sheet, the results and
  a mini dock.
- On its side, with a panel open: the compass bottom left, the dock (and Map view) stepping aside.
