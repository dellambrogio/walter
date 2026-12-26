# Map view and the map buttons

Moving the map itself: which way is north, flat or 3D, closer or farther. The code is
`app/src/ui/map/MapControls.tsx` (`MapViewMenu`, `MapButtons`).

## Map view and its popover

- **Not on a desktop**, where the map buttons (below) have it all.
- **The [dock](dock.md)'s last icon** (four arrows on slate, `Map view`), never faded, with no dot. A click opens its
  popover, like the dock's others: a click outside, the icon again or Escape (only the popover, not a panel behind it)
  closes it.
- **A pick closes it** (3D terrain, North up); only the zoom leaves it open, to go more than a step.

| Row | What it does | Notes |
| --- | --- | --- |
| **3D terrain** (a mountain) | a switch: the 3D terrain on or off | tilt in 3D with a right-drag or Ctrl+drag |
| **North up** (a needle, red to the north, turning with the map) | north up and no tilt again (`easeTo` bearing 0, pitch 0) | |
| **Zoom in**, **Zoom out** (+ and −) | a step closer or farther, a row each | not on a touch screen (two fingers zoom) |

## The map buttons, on a desktop

- **3D, North up, Zoom in, Zoom out**, top to bottom, a strip **always bottom right**, on the window's edge, as wide as the drawers'
  tabs (`--tab-w`) and drawn like them. 3D is a switch, in the accent colour when on; the needle turns with the map.
- **A panel leaves them their strip**: it sits left of it, with its mini dock or Edit's bar. An open drawer pushes them along, as its tabs.
- **Not on a touch screen or a phone** (or a window up to 720 px wide or 500 px high): the dock's Map view instead, with no
  compass on the map, even while it's turned.

## Rules

- **Not modes**: they act in any mode and change nothing else on the screen ([mode.md](mode.md)). The map's limits
  hold whatever they do (zoom 6 to 18).
- **What the map does, not what's on it**: a row here moves or shows the map; layers go in the Layers drawer or the
  [dock](dock.md), a mode's controls in the mode bar.
- **Animate map isn't here** but in the dock's [Layers](dock.md); it's the visitor's choice, kept in this browser: off, the map stands still. What
  it moves is chosen in the Layers drawer's Animation section ([layers.md](layers.md)).

## On a phone

- On its side, with a panel open, the dock steps aside, and Map view with it: close the panel to put north up.
