# On a phone

How the screen fits a phone, gathered from the other files. A phone is up to 720 px wide (`max-width: 720px`); a
phone on its side is a wide screen too short for the panels to stop above the dock (`max-height: 500px`); a touch
screen is `pointer: coarse` / `hover: none` (`ui/shared/phone.ts`).

## The screen

| Where | What |
| --- | --- |
| Top | the search bar, the filter chip and the Good hikes icon beside it |
| Bottom row | the [dock](dock.md), compact and centred, from the [activity switch](activity.md) to Layers |
| Right edge, above the row | the [map buttons](navigation.md), My location, 3D and North up |
| Above the row | the [mode bar](mode-bar.md) (a hike's mini dock, Edit's tools) |
| Over the bottom | a sheet: a panel or the results |

## Sheets

- **A detail panel** (a stage, a trail, a hike, a centre, a place) opens as a **peek**, its summary card, so the map shows
  what was picked; its head is dragged or tapped up to half and full height, and down again
  ([panel.md](panel.md)). It leaves the dock be.
- **A webcam's** is the same, but opens at half height, to show its picture.
- **The results** are a sheet at half the screen, in the open panel's place (back when they close), dragged down to
  close, sliding away behind the dock ([search.md](search.md)). The drawers' tabs step aside, so nothing floats over them
  (nor over a mini dock, as wide as its sheet).
- **The Flyover** covers the whole screen, lighter than elsewhere, its switches folded behind Layers ([mode-bar.md](mode-bar.md)).
- **On its side**: the panel the full height, the dock stepping aside while it's open.

## Rules

- **What the map is moved to show is above the sheet**, at the height it's open at: a stage, a whole route, a stop, the
  profile's spot.
- **A finger wide**: what's tapped is 44 px, all in `styles/touch.css`; on the map's edge the tabs and buttons are drawn 36 px wide and answer 9 px further out.
  Smaller only the hours of the Time popover (28 px wide, side by side; the steps beside them are 44) and, on a phone on its side, the calendar's days. The dock's icons are 48 px wide each, the filter chip and
  the drawer's grades sized for a touch; a drawn hike's handles bigger.
- **Popovers centred** above the bottom row, not on their icon, so they stay on screen; solid; the mini dock steps aside while one is open.
- **The drawers are solid**: the search bar and the filter chip are behind their title.
- **A dialog open** (Settings, About, Data…): the drawers and their tabs hide, back as they were when it closes.
- **No hover**: no tooltips on the map (a tap would leave one stuck), no zoom buttons (two fingers zoom), no compass
  (two fingers turn the map; North up is in the [map buttons](navigation.md)).
- **Picking closes**: a result, a place or a hike picked from a list closes the list and the keyboard, so the map shows
  it (the results are back when a hike picked from them closes); the keyboard's Search puts the keyboard away to show the results.
- **The phone's own ways**: Share is the share sheet (a copied link elsewhere), SBB and SchweizMobil links open their
  apps, a GPX goes to the share sheet.
- **The safe areas**: the map runs under the notch and the home bar; the controls stay clear of them.
- **A tap that lowers a sheet** is only that: it doesn't close the stage under it.
