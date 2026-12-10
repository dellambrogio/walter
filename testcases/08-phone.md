# 08 Phone and touch

Run on Android Chrome and iOS Safari (portrait, then landscape), or device mode at 360 × 740.

### PH-01 Layout
1. Open the site.

**Expected:** the map runs edge to edge (notch and home bar clear of the search, docks and drawer); the dock
spans the width with all icons visible at 360 px; navigation and scale bar sit above the dock; the page never
scrolls or widens; the filter chips scroll in their own row without a scrollbar.

### PH-02 No zoom on focus, Search key
1. Tap the search box, type, tap the keyboard's **Search** key.

**Expected:** iOS doesn't zoom the page in; the key reads Search and puts the keyboard away, showing the results.

### PH-03 Pick from the list
1. Tap a result.

**Expected:** the list and keyboard close; the map shows the stage below the chips and above the docks, its mini
dock (star, share, clone, Preview) above the layer dock; the details stay closed, a tab (‹) at the middle of the
right edge.

### PH-04 Pick on the map
1. Tap a stage line.

**Expected:** the map zooms to the stage, the details closed (the tab at the right edge); no hover tooltip stays
stuck.

### PH-05 The details drawer
Regression: on a real phone (not a narrow desktop window) the closed drawer, off the right edge, made the browser
zoom the page out: the mini dock was placed above the top of the screen and the drawer opened 32 px tall, the map
showing where its details should be. Run it on a phone, or device mode with touch.
1. Open a stage; tap the tab at the middle of the right edge; tap it again.
2. Open it, then pick another stage.
3. Do the same with a ski trail, a cross-country centre and a saved hike.

**Expected:** the details slide in from the right (most of the width, from the top to just above the mini dock),
the tab riding on their left edge, its arrow turned (›); the tab slides them out again. Another stage (trail,
centre, hike) opens with the details closed. The layer dock and the mini dock stay in view with the details out or
in; the panel's × closes the stage, the drawer and its tab with it. With reduced motion it opens without sliding.

### PH-06 Back gesture
1. Open a stage, use the phone's back gesture or button.

**Expected:** the stage closes (mini dock and tab with it); the site stays.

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

**Expected:** Edit's bar above the dock, the hike's details closed (the tab at the right edge); opened, the hint says "Tap the map to add points … tap
it to remove it."; the point follows the finger and the map doesn't pan under it; a tap removes the point;
working on the map puts the keyboard away.

### PH-10 Look at a hike
1. Save the hike, or open one from the list.

**Expected:** the details closed, the hike's mini dock (pencil, Preview, export, share, delete) above the dock;
the pencil starts Edit, the details closed again.

### PH-11 Settings on a phone
1. Open Settings, search a station.

**Expected:** the dialog is centred and fits; the suggestions are big enough to tap; the close button is easy
to hit.

### PH-12 Home screen
1. Add Walter to the home screen and open it from there.

**Expected:** it opens full screen without browser bars, with the light or dark background.

### PH-13 Markers stay under the drawer
1. Draw a hike with two points (PH-09) and open its details (the tab).
2. Pan the map so a point, the start's green ▶ or the end's flag, slides under the details.

**Expected:** the details cover the point; no marker (waypoint, stop pin, stage end) is drawn over them, the
dock or the buttons.

### PH-14 A tap opens only the panel
**Needs:** a phone; Weather & views → Webcams on (also a place, a cross-country centre and a ski trail, in their presets).
1. Tap a webcam.
2. Close it, then tap a place, a cross-country centre and a ski trail in turn.

**Expected:** each opens its panel (the webcam's panorama, the place, the centre, the trail) with no tooltip left
over it on the map.
