# 08 Phone and touch

Run on Android Chrome and iOS Safari (portrait, then landscape), or device mode at 360 × 740.

### PH-01 Layout
1. Open the site.

**Expected:** the map runs edge to edge (notch and home bar clear of the search, docks and sheets); one row at the
bottom: the dock, compact and centred, its icons side by side (the activity, calendar, Time, Weather and
Layers); just above it on the right edge **3D** and **North up**, no Zoom; no compass on the map, even turned with two fingers (**North up**, its needle turning with the map, turns it
back); the search box across the top, ☰ Walter (the menu) at its left end and the lens (the results) at its right; the Layers and Legend tabs on the right edge (with a stage open, the
mini dock just above the dock); no scale bar on the map (it's in the legend); the page never
scrolls or widens; the filter chip is on the same line as the search box, to its right.

### PH-02 No zoom on focus, Search key
Regression: with many places found and no hikes in the map area (`Brienz` zoomed in on the Gotthard), the places,
the sort and "None in this part of the map" ran out of the results sheet over the dock.
1. Tap the search box, type, tap the keyboard's **Search** key.
2. Zoom in on the Gotthard, turn on **Map area only**, search `Brienz`, tap **Search**.

**Expected:** iOS doesn't zoom the page in; the key reads Search and puts the keyboard away, showing the results.
With `Brienz` everything stays inside the sheet: the places scroll in their own part, the sort and
"None in this part of the map" below them, nothing over the dock.

### PH-03 Pick from the list
Regression: on a real phone the first tap on a result, with the keyboard up, only put the keyboard away: the sheet
dropped under the finger and the tap landed on the map, the stage not opened. Run it on a phone.
1. Tap the search box and type; with the keyboard still up, tap a result once.

**Expected:** with the keyboard up, the results are a sheet just above it, the map in view between the filter chip and
the list; the Layers and Legend tabs aren't over it (regression), and are back once it closes. One tap on a result closes the list and the keyboard and opens it; the map flies to the stage, below the filter chip and above
its summary card. The card (the route's name and stage, km · time · ascent · from → to, a ×) sits above the mini
dock (star, Hiked, Flyover, its icon moving every few seconds, share), the mini dock above the layer dock.

### PH-04 Pick on the map
1. Tap a stage line.

**Expected:** the map zooms to the stage, its summary card above the mini dock; no hover tooltip stays stuck.

### PH-05 The details sheet
Regression: on a real phone (not a narrow desktop window) the closed drawer, off the right edge, made the browser
zoom the page out: the mini dock was placed above the top of the screen and the drawer opened 32 px tall, the map
showing where its details should be. Run it on a phone, or device mode with touch. Regression too: at half, a
tap on an empty spot of the map closed the stage instead of lowering it to its card.
1. Open a stage; tap its summary card; tap the grip at the top; tap it again.
2. Drag the grip up to the top, then down to the bottom; drag it half way up.
3. At half, tap an empty spot of the map; tap it again. Then open it again and pick another stage.
4. Do the same with a ski trail, a cross-country centre and a saved hike.

**Expected:** the card opens the details to half the screen, the grip to the full height (just below the top),
then back to the card; a drag follows the finger and settles at the nearest of the three, never below the card.
The details scroll inside the sheet, the grip and × stay at its top. The mini dock stays under the sheet, the
dock below it. A tap on the map lowers it to the card, the stage still open (a second tap on nothing closes it); another
stage opens at the height last picked with the grip or a drag (here half: the map's tap doesn't count, see SP-26),
a trail, centre or hike as its card. The layer dock and the mini dock stay in view at any height; the ×
closes the stage, the sheet with it. With reduced motion the heights change without sliding.

### PH-06 Back gesture
1. Open a stage, use the phone's back gesture or button.

**Expected:** the stage closes (mini dock and tab with it); the site stays.

### PH-07 Dock popovers and names
1. Tap each dock icon.

**Expected:** popovers (the activities' too) are centred on the screen above the dock, one at a time; no stuck name tips after a tap.

### PH-20 Tap targets of 44 px
Needs: a phone, or device mode at 360 × 740 with touch.
1. Open the site in Hiking; tap the **Layers** tab; scroll the drawer; tap a layer's row.
2. Switch to Cross-country skiing and look at the dock and Layers again; then try a wider phone (414 px).

**Expected:** the dock's icons (the activity, the hiking day, Time, Weather, Layers) side by side, the dock centred and only as wide as they are, the activity's smaller with its short name ("XC ski") under it and a ▾ beside it, the others all the same size, each
48 px wide to tap (the activity 60 px), the same on a wider phone; Weather's and Layers' popovers centred on the screen above the row. Layers slides in from the right, most of the screen wide, scrolling if
taller than the screen; each layer's row is at least 36 px tall and the whole row toggles it, its section's count
following. The search box and the filter chip are 44 px tall, its presets open just under it; with a stage open
the mini dock is above the dock, nothing overlapping.

### PH-08 Share sheet
1. In a stage, a ski trail and a saved hike, tap **Share**.

**Expected:** the phone's OS share sheet opens; closing it does nothing else. (There is no copy fallback anymore.)

### PH-09 Draw a hike by touch
1. **My Hikes** (its tab on the right edge) → **+ New hike**.
2. Tap the map twice.
3. Drag a point with a finger.
4. Tap a point, then **Remove point** in its menu.

**Expected:** Edit's bar above the dock, as wide as the hike's card, each tool with its text (none cut at 360 px), the hike's summary card above it ("Tap the map to add points"); opened, the hint says "Tap the map to add points … tap
it to remove it (Remove in its menu)."; the point follows the finger and the map doesn't pan under it; a tap on a
point opens its small menu (its name, **Remove point**), not removing it at once, and Remove point removes it;
working on the map puts the keyboard away.

### PH-10 Open a hike
1. Save the hike, or open one from the list.

**Expected:** the hike's summary card (name, km · time · ascent), its mini dock (pencil, Hiked, GPX, then Flyover, share,
delete, on two rows) above the dock; the pencil starts Edit, the details back to the card.

### PH-11 Settings on a phone
1. Open Settings, search a station.

**Expected:** the dialog is centred and fits; the suggestions are big enough to tap; the close button is easy
to hit.

### PH-12 Home screen
1. Add Walter to the home screen and open it from there.

**Expected:** the icon on the home screen is Walter's white W with a red + on black (not a screenshot or a letter); it opens
full screen without browser bars, with the light or dark background.

### PH-13 Markers stay under the sheet
1. Draw a hike with two points (PH-09) and drag its details to half the screen.
2. Pan the map so a point, the start's green ▶ or the end's flag, slides under the details.

**Expected:** the details cover the point; no marker (waypoint, stop pin, stage end) is drawn over them, the
dock or the buttons.

### PH-14 A tap opens only the panel
**Needs:** a phone; Weather → Webcams on (also a place, a cross-country centre and a ski trail, in their activities).
1. Tap a webcam.
2. Close it, then tap a place, a cross-country centre and a ski trail in turn.

**Expected:** each opens its panel (the webcam's panorama, the place, the centre, the trail) with no tooltip left
over it on the map.

### PH-15 The filter chip on a phone
Regression: the search box and the red chip showed through the title of the Layers, Legend and My Hikes drawers.
1. Look to the right of the search box; tap the chip, then **All filters…**; scroll the drawer.
2. Pick a preset, so the chip is red; open Layers, Legend and My Hikes by their tabs.

**Expected:** one chip, never a row that scrolls; its presets open whole under it, over the results if they're open. The drawer covers most of the screen, its count and
Clear staying at the foot; the presets, grades and buttons are at least 44 px tall. 2: each drawer is solid, nothing of the search or the chip seen through it.

### PH-16 Results as a sheet
1. Tap the lens 🔍 at the end of the search box to show the results without typing.
2. Drag the list's grip up, then down past its bottom.

**Expected:** the results are a sheet above the dock at half the screen, the map in view above them (with **Map area
only** on, the count follows it); dragged up, they fill the screen to just below the top; dragged down, they go (the lens
shows them again). With a stage open, its card steps aside while the results are shown and comes back after.

### PH-17 The welcome on a phone
**Needs:** a first visit (a private window).
1. Open the site in portrait, then turn the phone to landscape.

**Expected:** the welcome fits the screen; its middle scrolls, the title and its ×, Skip and Done stay in view
either way up.

### PH-18 The screen stays on
**Needs:** a phone with the screen set to go off after 30 s.
1. Open a stage and leave the phone untouched for a minute; then close it and wait again.
2. Open a saved hike, switch to another app and back, and wait.

**Expected:** with a stage (a trail, a saved hike) open the screen stays on, after coming back too; closed, it goes
off as usual. Drawing a hike doesn't keep it on.

### PH-19 The weather's days
1. Open a stage with a hiking day set late in the week (the calendar).
2. In the details, tap the Weather's field; pick another day.

**Expected:** the field shows the hiking day's forecast on one line, nothing cut off at 360 px wide. Its list has the 7 days, a line each,
the hiking day highlighted, nothing scrolling sideways; the day picked closes it and shows in the field.

### PH-21 The mini dock and the edit bar stay clear of the dock (regression)
**Needs:** a phone, or a narrow touch window (360 and 412 px wide).
1. Open `#hike=8.99,46.19/9.01,46.2&name=Test&ov=my-hikes&3d=1` (it opens drawing).
2. Save it; then switch the activity to Winter hiking and back to Hiking.
3. Open a stage (e.g. `#stage=2.12`).

**Expected:** at every step the bar (Edit's tools, then the hike's or the stage's mini dock) is as wide as the
dock and just above it, nothing overlapping. On a 360 px screen
Edit's tools get a little narrower (regression: the edit bar ran under the map view button, then beside it).

### PH-22 A dialog can always be closed (regression)
**Needs:** a phone with a notch or a home bar (an iPhone, in Safari and added to the home screen), or an emulated
one (360 × 740, touch) with safe areas set (59 px top, 34 px bottom).
1. Open **☰ Walter** (left of the search box), then Data; scroll its data providers to the end; tap its ×.
2. The same for About and Settings.

**Expected:** each dialog sits between the status bar and the home bar, the × fully visible and tappable, even
scrolled to the end (the title and × stay at the top while the rest scrolls under them); the × closes it.
(Regression: About filled the screen with its × under the status bar and no backdrop to tap, so it couldn't be
closed.)

### PH-23 Panels fit the screen (regression)
**Needs:** a phone (or an emulated one, 390 px wide, touch).
1. Open **☰ Walter** (left of the search box), then Data; scroll its data providers to the end; close it. The same for
   About, Settings and Activities (the activity switch → Edit activities…).
2. Open the Legend from its tab at the right edge, then close it.

**Expected:** each panel fits the screen's width with a small margin, nothing cut off on the right, and the page
doesn't zoom out or pan sideways; Data's providers and Settings scroll to their end. The closed legend never widens the page.

### PH-24 3D and North up beside a panel
**Needs:** a phone (or an emulated one, 390 × 780, touch).
1. Tap **3D** (right edge, just above the dock), turn the map with two fingers, then tap **North up** (the needle).
2. Open the Layers drawer from its tab, then close it.
3. Open a stage; drag its card to half height, then down again. Close it.
4. Turn the phone on its side and open the stage again.

**Expected:** 3D tilts the map and turns to the accent colour; the needle turns with the map, and North up puts it north and flat.
The two buttons are a strip on the screen's edge, like the drawers' tabs, and move with them beside the open drawer. With the
stage's card open they're just above it, under the tabs, touching neither; at half height they hide, and come back after. On its
side they're in the bottom right corner, the panel left of them. The dock has no Map view.

### PH-25 Dragging the results down leaves the dock clean (regression)
**Needs:** a phone (or an emulated one, 390 × 844, touch), Hiking.
1. Tap the lens: the results open at half the screen. Drag their grip slowly down to just above the dock, without letting go.
2. Let go.
3. Open them again, drag the grip a little down and let go; then tap the sort's button.

**Expected:** 1: the sheet gets lower, its text cut at its edge, none of it over the dock's icons. 2: it slides away behind the dock,
without growing again on the way; the dock stays whole. 3: it goes back to half the screen; the sort's menu shows whole.
