# The map buttons

Moving the map itself: where you are, which way is north, flat or 3D, closer or farther. The code is
`app/src/ui/map/MapControls.tsx` (`MapButtons`), placed by `styles/map-controls.css`.

- **My location, 3D, North up, Zoom in, Zoom out**, top to bottom, a strip **bottom right**, on the window's edge, as wide as the drawers'
  tabs (`--tab-w`) and drawn like them, the same on every screen. No folder for them in the [dock](dock.md).
- **My location** (`map/MyLocation.tsx`) shows where the device is: a blue dot, in a paler circle as wide as the position is
  uncertain. The map goes there once, then stays the visitor's to move while the dot follows. Pressed again: back to the dot
  if it's out of view, else it's hidden. Each time the map goes to the dot, the hiking day becomes **today** and Time **this hour**
  (Play stops): where you are is about now. Both stay when the dot is hidden, and can be changed as ever. The position is asked for only on a press, never kept or sent. Refused, not found or
  outside Switzerland: a line beside the button says so for some seconds.
- **3D** is a switch, in the accent colour when on (tilt with a right-drag or Ctrl+drag); **North up** puts north up with no
  tilt (`easeTo` bearing 0, pitch 0), its needle, red to the north, turning with the map.
- **No zoom on a touch screen or a small window** (up to 720 px wide or 500 px high): two fingers or the wheel zoom.
- **A panel leaves them their strip**: it sits left of it, with its mini dock or Edit's bar. An open drawer pushes them along, as its tabs.

## The map's credits

- **A © bottom left** (`map/mapCredits.ts`), on a phone in the corner beside the dock (open, above the dock or an open panel's card, as its text needs the width), and top left in the Panorama: who made what
  the map shows ("© swisstopo | © OpenStreetMap contributors"), only of the layers that are on. Open at the start, it folds after 5 s, when
  the map is moved or at a click anywhere (its own text, a panel); a click on the © opens it again, for 5 s at most. Dark grey with a white halo, straight on the map as its labels, no background (in the Panorama a background while it's open, as a peak's label can lie under it). **It must stay**: OpenStreetMap's licence asks for it on the map. A new layer's source gets its `attribution`.

## Rules

- **Not modes**: they act in any mode and change nothing else on the screen ([mode.md](mode.md)). The map's limits
  hold whatever they do (zoom 6 to 18).
- **What the map does, not what's on it**: a row here moves or shows the map; layers go in the Layers drawer or the
  [dock](dock.md), a mode's controls in the mode bar.
- **Animate map isn't here** but in the dock's [Layers](dock.md); it's the visitor's choice, kept in this browser: off, the map stands still. What
  it moves is chosen in the Layers drawer's Animation section ([layers.md](layers.md)).

## On a phone

- **Taller buttons**, 44 px (40 px on its side, 32 px on a very short one), to tap.
- **No My location** beside a panel's card on a phone under 640 px high: no room.
- **Just above the dock**; with a panel's card open, just above the card, the drawers' tabs moving up to make room.
- **Hidden** while a panel is half or fully open or the results show (no room beside the sheet), and while a dialog is open.
