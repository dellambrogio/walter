# The navigation buttons

Moving the map itself: which way is north, flat or 3D, closer or farther, still or moving. The code is
`app/src/ui/map/MapControls.tsx`, in the map dock (`.map-dock`, bottom right).

## The button and its menu

- **One round button** (four arrows, `Map view`), level with the [activity switch](activity.md) opposite. A click pops
  its menu up above it, over everything; a click outside, the button again or Escape (only the menu, not a panel behind
  it) closes it.
- **A pick closes the menu** (3D terrain, Animate map, North up); only the zoom leaves it open, to go more than a step.

| Row | What it does | Notes |
| --- | --- | --- |
| **3D terrain** (a mountain) | a switch: the 3D terrain on or off | tilt in 3D with a right-drag or Ctrl+drag |
| **Animate map** (a folded map with a small ▶) | a switch: what moves on the map, the vehicles, hikers and lifts, the clouds drifting, the rain and snow | the Settings' Animate map at hand; the ▶ is a small sign on the map, never a ▶ / ⏸ button of its own (that Play is Time's, in the [dock](dock.md)); not shown when the system asks for reduced motion |
| **North up** (the compass's needle) | north up and no tilt again (`easeTo` bearing 0, pitch 0) | |
| **Zoom in**, **Zoom out** (+ and −) | a step closer or farther, a row each | not on a touch screen (two fingers zoom) |

- **The compass** (a needle, red to the north) is a button of its own **only while the map is turned**: it says north
  isn't up, turns with the map, and a click is North up. Beside the menu button; on a phone above it.

## Rules

- **Round buttons**, a finger wide on a touch screen; their names on hover and for a screen reader.
- **Not modes**: they act in any mode and change nothing else on the screen ([mode.md](mode.md)). The map's limits
  hold whatever they do (zoom 6 to 18).
- **What the map does, not what's on it**: a row here moves or shows the map; layers go in the Layers drawer or the
  [dock](dock.md), a mode's controls in the mode bar.
- **Animate map is the visitor's choice**, kept in this browser like the setting: off, the map stands still.

## On a phone

- In the bottom row, beside the [dock](dock.md) and opposite the [activity switch](activity.md): the menu button in
  the row, the compass above it when shown.
- Hidden behind a webcam's or a place's sheet (a hike's leaves them), like the dock.
