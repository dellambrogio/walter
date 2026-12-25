# On a phone

How the screen fits a phone, gathered from the other files. A phone is up to 720 px wide (`max-width: 720px`); a
phone on its side is a wide screen too short for the panels to stop above the dock (`max-height: 500px`); a touch
screen is `pointer: coarse` / `hover: none` (`ui/shared/phone.ts`).

## The screen

| Where | What |
| --- | --- |
| Top | the search bar, the chips under it while the results are open |
| Bottom row | the [dock](dock.md), the whole width, from the [activity switch](activity.md) to the [Map view](navigation.md) (the compass, when shown, above it on the right) |
| Above the row | the [mode bar](mode-bar.md) (a hike's mini dock, Edit's tools, Preview's player) |
| Over the bottom | a sheet: a panel or the results |

## Sheets

- **A detail panel** (a stage, a trail, a hike, a centre, a place) opens as a **peek**, its summary card, so the map shows
  what was picked; its head is dragged or tapped up to half and full height, and down again
  ([panel.md](panel.md)). It leaves the dock be.
- **A webcam's** takes the full width: the dock and the compass hide behind
  it; the mode bar takes the bottom and lifts the sheet above itself.
- **The results** are a sheet at half the screen, in the open panel's place (back when they close), dragged down to
  close ([search.md](search.md)). The compass and the drawers' tabs step aside, so nothing floats over them
  (nor over a mini dock, as wide as its sheet).
- **On its side**: the panel the full height, the dock stepping aside while it's open (the compass bottom left).

## Rules

- **What the map is moved to show is above the sheet**, at the height it's open at: a stage, a whole route, a stop, the
  profile's spot.
- **A finger wide**: the dock's icons share its width (about 48 px each at 390 px), the compass and the chips sized
  for a touch; a drawn hike's handles bigger.
- **Popovers centred** above the bottom row, not on their icon, so they stay on screen; solid, in front of the compass; the mini dock steps aside while one is open.
- **A dialog open** (Settings, About, Data…): the drawers and their tabs hide, back as they were when it closes.
- **No hover**: no tooltips on the map (a tap would leave one stuck), no zoom buttons (two fingers zoom), no compass
  until the map is turned (two fingers turn it).
- **Picking closes**: a result, a place or a hike picked from a list closes the list and the keyboard, so the map shows
  it; the keyboard's Search puts the keyboard away to show the results.
- **The phone's own ways**: Share is the share sheet (a copied link elsewhere), SBB and SchweizMobil links open their
  apps, a GPX goes to the share sheet.
- **The safe areas**: the map runs under the notch and the home bar; the controls stay clear of them.
- **A tap that lowers a sheet** is only that: it doesn't close the stage under it.
