# Map view and the compass

Moving the map itself: which way is north, flat or 3D, closer or farther. The code is
`app/src/ui/map/MapControls.tsx` (`MapViewMenu`, `MapButtons`, `Compass`).

## Map view and its popover

- **Not on a desktop**, where the map buttons (below) have it all.
- **The [dock](dock.md)'s last icon** (four arrows on slate, `Map view`), never faded, with no dot. A click opens its
  popover, like the dock's others: a click outside, the icon again or Escape (only the popover, not a panel behind it)
  closes it.
- **A pick closes it** (3D terrain, North up); only the zoom leaves it open, to go more than a step.

| Row | What it does | Notes |
| --- | --- | --- |
| **3D terrain** (a mountain) | a switch: the 3D terrain on or off | tilt in 3D with a right-drag or Ctrl+drag |
| **North up** (the compass's needle) | north up and no tilt again (`easeTo` bearing 0, pitch 0) | |
| **Zoom in**, **Zoom out** (+ and −) | a step closer or farther, a row each | not on a touch screen (two fingers zoom) |

## The map buttons, on a desktop

- **3D, North up, Zoom in, Zoom out**, top to bottom, a strip **always bottom right**, on the window's edge, as wide as the drawers'
  tabs (`--tab-w`) and drawn like them. 3D is a switch, in the accent colour when on; the needle turns with the map.
- **A panel leaves them their strip**: it sits left of it, with its mini dock or Edit's bar. An open drawer pushes them along, as its tabs.
- **Not on a touch screen or a phone** (or a window up to 720 px wide or 500 px high): the compass instead.

## The compass

- **The compass** (a needle, red to the north), where the map buttons aren't, is a round button of its own, bottom right, **only while the map is turned**: it says north
  isn't up, turns with the map, and a click is North up.

## Rules

- With a hike's, a trail's, a centre's or a closure's panel open in a wide window, it's just left of the panel ([panel.md](panel.md)).
- **The compass a finger wide** on a touch screen; its name on hover and for a screen reader.
- **Beside an open panel** in a window 1230 to 1379 px wide, it sits just above the dock's level, as the dock would reach it.
- **Not modes**: they act in any mode and change nothing else on the screen ([mode.md](mode.md)). The map's limits
  hold whatever they do (zoom 6 to 18).
- **What the map does, not what's on it**: a row here moves or shows the map; layers go in the Layers drawer or the
  [dock](dock.md), a mode's controls in the mode bar.
- **Animate map isn't here** but in the dock's [Layers](dock.md); it's the visitor's choice, kept in this browser like the setting: off, the map stands still. What
  it moves is chosen in the Layers drawer's Animation section ([layers.md](layers.md)).

## On a phone

- The compass above the dock, on the right, or above what's open there; it steps aside for a hike's sheet, the results and
  a mini dock.
- On its side, with a panel open: the compass bottom left, the dock (and Map view) stepping aside.
