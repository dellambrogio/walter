# 08 Phone and touch

Run on Android Chrome and iOS Safari (portrait, then landscape), or device mode at 360 × 740.

### PH-01 Layout
1. Open the site.

**Expected:** the map runs edge to edge (notch and home bar clear of the search, docks and sheet); the dock
spans the width with all icons visible at 360 px; navigation and scale bar sit above the dock; the page never
scrolls or widens; the filter chips scroll in their own row without a scrollbar.

### PH-02 No zoom on focus, Search key
1. Tap the search box, type, tap the keyboard's **Search** key.

**Expected:** iOS doesn't zoom the page in; the key reads Search and puts the keyboard away, showing the results.

### PH-03 Pick from the list
1. Tap a result.

**Expected:** the list and keyboard close; the stage opens in a bottom sheet and the map shows the stage above
it, below the chips.

### PH-04 Pick on the map
1. Tap a stage line.

**Expected:** the sheet opens and the map zooms to the stage above it; no hover tooltip stays stuck.

### PH-05 Sheet handle
1. Tap the handle; tap again.
2. Swipe it down, swipe it up.
3. Fold it, then pick another stage.

**Expected:** it folds to a peek (name, stops, stats) and back; swipes set it by direction; a new stage opens
it full.

### PH-06 Back gesture
1. Open a stage, use the phone's back gesture or button.

**Expected:** the sheet closes; the site stays.

### PH-07 Dock popovers and names
1. Tap each dock group.

**Expected:** popovers are centred on the dock and stay on screen; no stuck name tips after a tap.

### PH-08 Share sheet
1. In a stage, tap the share icon; in a saved hike, tap **Share**.

**Expected:** the phone's share sheet opens; closing it does nothing else.

### PH-09 Draw a hike by touch
1. Dock → My Hikes → **Draw new hike**.
2. Tap the map twice.
3. Drag a point with a finger.
4. Tap a point.

**Expected:** the sheet starts folded with the name and buttons; the hint says "Tap the map to add points … tap
it to remove it."; the point follows the finger and the map doesn't pan under it; a tap removes the point;
working on the map puts the keyboard away.

### PH-10 Look at a hike
1. Save the hike, or open one from the list.

**Expected:** the sheet opens full; the pencil folds it again for drawing.

### PH-11 Settings on a phone
1. Open Settings, search a station.

**Expected:** the dialog is centred and fits; the suggestions are big enough to tap; the close button is easy
to hit.

### PH-12 Home screen
1. Add Walter to the home screen and open it from there.

**Expected:** it opens full screen without browser bars, with the light or dark background.

### PH-13 Markers stay under the sheet
1. Draw a hike with two points (PH-09) and open the sheet full.
2. Pan the map so a point, the start's green ▶ or the end's flag, slides under the sheet.

**Expected:** the sheet covers the point; no marker (waypoint, stop pin, stage end) is drawn over the sheet, the
dock or the buttons.

### PH-14 A tap opens only the panel
**Needs:** a phone; Weather & views → Webcams on (also a place, a cross-country centre and a ski trail, in their presets).
1. Tap a webcam.
2. Close it, then tap a place, a cross-country centre and a ski trail in turn.

**Expected:** each opens its panel (the webcam's panorama, the place, the centre, the trail) with no tooltip left
over it on the map.
