# The navigation buttons

Moving the map itself: which way is north, flat or 3D, closer or farther, still or moving. The code is
`app/src/ui/map/MapControls.tsx`, in the map dock (`.map-dock`, bottom right).

## The buttons, top to bottom

| Button | A click | Notes |
| --- | --- | --- |
| **Compass** (a needle, red to the north) | north up and no tilt again (`easeTo` bearing 0, pitch 0) | turns with the map; on a phone shown only once the map is turned (two fingers turn it) |
| **Animate map** (a folded map with a small ▶) | switches what moves on the map on or off: the vehicles, hikers and lifts, the clouds drifting, the rain and snow | the Settings' Animate map at hand; a switch lit when on, its icon the same on and off: the ▶ is a small sign on the map, never a ▶ / ⏸ button of its own (that Play is Time's, in the [dock](dock.md)), and no dot (it reads as "you are here"); not shown when the system asks for reduced motion |
| **2D / 3D** | the 3D terrain on or off; it says what a click gives ("3D" on the flat map, "2D" in 3D) | tilt in 3D with a right-drag or Ctrl+drag |
| **+** and **−** | zoom in or out a step | not on a touch screen (two fingers zoom) |

## Rules

- **Just buttons, round, on a panel**, a finger wide on a touch screen; their names on hover and for a screen reader.
- **Not modes**: they act in any mode and change nothing else on the screen ([mode.md](mode.md)). The map's limits
  hold whatever they do (zoom 6 to 18).
- **What the map does, not what's on it**: a button here moves or shows the map; layers go in the Layers drawer or the
  [dock](dock.md), a mode's controls in the mode bar.
- **Animate map is the visitor's choice**, kept in this browser like the setting: off, the map stands still.

## On a phone

- In the bottom row, beside the [dock](dock.md) and opposite the [activity switch](activity.md): 2D/3D in the row,
  Animate map above it, the compass above that when shown.
- Hidden behind a webcam's or a place's sheet (a hike's leaves them), like the dock.
