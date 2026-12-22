# On a phone

How the screen fits a phone, gathered from the other files. A phone is up to 720 px wide (`max-width: 720px`); a
phone on its side is a wide screen too short for the panels to stop above the dock (`max-height: 500px`); a touch
screen is `pointer: coarse` / `hover: none` (`ui/shared/phone.ts`).

## The screen

| Where | What |
| --- | --- |
| Top | the search bar, the chips under it while the results are open |
| Bottom row | the [activity switch](activity.md) left, the [dock](dock.md) in the middle, the [navigation buttons](navigation.md) right (2D/3D in the row; Animate map, then the compass when shown, above it) |
| Above the row | the [mode bar](mode-bar.md) (a hike's mini dock, Edit's tools, Preview's player) |
| Over the bottom | a sheet: a panel or the results |

## Sheets

- **A detail panel** (a stage, a trail, a hike, a centre) opens as a **peek**, its summary card, so the map shows
  what was picked; its head is dragged or tapped up to half and full height, and down again
  ([panel.md](panel.md)). It leaves the dock and the activity switch be.
- **A webcam's or a place's** takes the full width: the dock, the activity switch and the map's buttons hide behind
  it; the mode bar takes the bottom and lifts the sheet above itself.
- **The results** are a sheet at half the screen, in the open panel's place (back when they close), dragged down to
  close ([search.md](search.md)). Animate map and the compass step aside, so nothing floats over them
  (nor over a mini dock, as wide as its sheet).
- **On its side**: the panel the full height beside the map's buttons, the dock stepping aside while it's open.

## Rules

- **A finger wide**: the dock's icons 48 px (narrower alike on a narrow phone), the round buttons and the chips sized
  for a touch; a drawn hike's handles bigger.
- **Popovers centred** above the bottom row, not on their icon, so they stay on screen; solid, in front of the map's
  buttons and the activity switch; the mini dock steps aside while one is open.
- **No hover**: no tooltips on the map (a tap would leave one stuck), no zoom buttons (two fingers zoom), no compass
  until the map is turned (two fingers turn it).
- **Picking closes**: a result, a place or a hike picked from a list closes the list and the keyboard, so the map shows
  it; the keyboard's Search puts the keyboard away to show the results.
- **The phone's own ways**: Share is the share sheet (a copied link elsewhere), SBB and SchweizMobil links open their
  apps, a GPX goes to the share sheet.
- **The safe areas**: the map runs under the notch and the home bar; the controls stay clear of them.
- **A tap that lowers a sheet** is only that: it doesn't close the stage under it.
