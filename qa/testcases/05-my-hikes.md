# 05 My Hikes

**Needs:** all of them, the **Hiking** activity (the dock's first icon): in winter a fresh profile opens in Winter
hiking, whose My Hikes drawer has no **+ New hike** (it draws on the summer trails).

### MH-01 Start drawing
1. **My Hikes** (its tab on the right edge) → **+ New hike**.

**Expected:** the panel opens with eyebrow **New hike**, an empty name and the hint "Click the map to add
points: the line follows the hiking trails between them, and the streets near a point. Drag a point to move it,
Alt+click or right-click it to remove it; drag a dot on the line to add a point there."
The cursor over the map is a (+). The mode bar is just below the panel and as wide (on a phone under the sheet, above the dock): Undo, Redo, Reverse,
Loop, Clear and Save, each with its text under its icon; no "Edit", no hint and no ×.

### MH-02 Add points, line along the trails
1. Click the map at two places on hiking trails a few km apart.
2. Click a third place.

**Expected:** the start has a green ▶, the end a chequered flag; the line follows the trails and the points
snap onto the nearest point of a trail (not a junction further along it); the hint goes; Length, Time, Ascent, Descent, the elevation profile and the DIN
33466 note appear; the stats and the line dim while the line is routed again.

### MH-03 Automatic name
1. After MH-02, look at the name field.
2. Move the end point to another village.

**Expected:** the name is filled from where it starts and ends (place, peak or hut names of the base map, else
the nearest stop); its tooltip says it's named automatically; it changes when the ends move.

### MH-04 Typed name
1. Type a name.
2. Empty the field and leave it.

**Expected:** the typed name stays when the ends move; emptied, it goes back to the automatic name.

### MH-05 Move and remove points
1. Hover a point: the cursor is a hand; hold Alt: it's a (−).
2. Drag a point to another trail.
3. Alt+click a middle point.
4. Click a point without Alt.
5. Right-click a middle point: a small menu names it (`Point 2 of 4`, Start, End) with **Remove point**. Click the map
   beside it; then open it again and press **Remove point**.
6. Phone: tap a point.

**Expected:** the line is routed again after the drag and after the removal; a plain click on a point doesn't
remove it or add one; the map doesn't pan while dragging a point. The click beside the menu only closes it (no point
added); Remove point removes it. On a phone the tap opens the same menu and removes nothing by itself.

### MH-06 Undo, Redo, Reverse, Clear
1. With 3+ points, move a middle point, then click **Undo** in the mode bar (below the panel), then **Redo**.
2. Click **Reverse**, then **Clear all points**, then **Undo** twice.
3. Ctrl+Z, Ctrl+Shift+Z (⌘ on a Mac) with the focus on the map; then in the name field.

**Expected:** Undo puts back the change before, whatever it was: the moved point goes back where it was (not the last
point dropped), Redo moves it again; Reverse swaps start and end markers and the line's direction (ascent and descent
swap); Clear empties it and the hint is back, and Undo brings all the points back, then undoes the Reverse. The keys
do the same on the map, and undo the typing in the name field. Undo is disabled with nothing to undo, Redo with
nothing undone (and after a new change), Clear with no points, Reverse with fewer than two. A new or opened hike
starts with nothing to undo.

### MH-07 Save
1. Draw a hike with a name, click **Save to My Hikes** in the mode bar.

**Expected:** "Saving…" briefly, then the mode bar goes and the panel shows the hike to look at (eyebrow
**My Hikes**; the pencil and Delete in the mini dock below its panel); **Show my hikes** gets switched on; the hike is on the map and
in the results list. Save is disabled with fewer than two points or no name ("Give it a name first").

### MH-08 Stops, weather and plan of a hike
1. Open a saved hike with and without a start station.

**Expected:** the start and end stops as a stage's buttons (`Start Wengen · 5 min walk`, no walk when the hike is at the
stop, or "no stop near"); without a start station, the "Choose start station" hint; a click shows the stop on the map; with a start station, the walks to them drawn on the map, the
weather and the same Plan as a stage (02), for the hiking day.

### MH-09 Open a saved hike
1. Close the panel. Click the hike on the map.
2. Close it, open another from the results list.
3. With one open, click another under **My Hikes** in the panel.

**Expected:** each opens it to look at, flying the map to it; the panel has no list of My Hikes (they're in the
results list and on the map).

### MH-10 Rename while looking at it
1. Open a saved hike, change its name, press Enter.
2. Reload and open it again.

**Expected:** the new name is saved straight away (no Edit needed) and shows in the results and on the map.

### MH-11 Edit, Done
1. Open a saved hike and press the pencil.
2. Move a point.
3. Press **Done** in the mode bar.

**Expected:** the mode bar shows while editing; eyebrow **My Hikes · editing**, then **· unsaved changes** after the move; Done's tooltip reads
"Done: save the changes"; Done saves and goes back to looking at it. Done without changes just stops editing.

### MH-12 Edit, Cancel
1. Edit a saved hike, move and add points, rename it.
2. Press **Escape** (back to it as saved).

**Expected:** points, line and name are as saved; the mode bar goes and the panel is back to looking at it.

### MH-13 Leaving unsaved work asks first
1. Draw two points of a new hike, then click the hike panel's **×** (Stop drawing).
2. Click Cancel in the dialog; then click **×** again and click OK.
3. Same with **Escape** (with the My Hikes drawer open, the first Escape only closes the drawer).

**Expected:** "Discard the unsaved hike?" (the browser's own dialog); Cancel keeps the drawing, OK drops it. A new hike
with no points closes without asking. While drawing, the results list is hidden, so no result can be clicked.

### MH-14 Picking on the map replaces a hike being looked at
1. Open a saved hike (not editing), then click a stage, a webcam, a place or a closure on the map.
2. Edit a hike and click a stage line.

**Expected:** in step 1 the picked panel takes the hike's place without asking; in step 2 a point is added
instead and the hike stays.

### MH-15 Export GPX
1. Open a hike named `Ëiger & co`, click **Export GPX**.

**Expected:** a `.gpx` downloads, named after the hike without unsafe characters; it opens in a GPX viewer
with the name and the track with elevations. Disabled with fewer than two points.

### MH-16 Share a hike
1. Desktop: click **Share**.
2. Open the copied link in a private window.
3. Click **Save to My Hikes** there.

**Expected:** the icon turns to a tick and the tooltip "Link copied" for 2 s; the link has `#hike=lon,lat/…`
and `&name=` only for a typed name; it opens the hike as **New hike**, drawn, the map fitted to it, routed
again; saving keeps it in that browser. If the clipboard is blocked, the panel shows the link in a field to copy
by hand.

### MH-17 Broken share link
1. Open `#hike=7.9,46.6` (one point) and `#hike=abc,def/1,2`.

**Expected:** no hike panel; the page opens as usual.

### MH-18 Delete
1. Open a saved hike, click **Delete**, Cancel; then again, OK.

**Expected:** `Delete “<name>”?`; OK removes it from the map and the results, and closes the panel.

### MH-19 Show my hikes off
1. **Layers** → My Hikes → switch **Show my hikes** off.
2. Start drawing.

**Expected:** saved hikes leave the map (still in the results); while a hike is open or drawn they show again.

### MH-20 Hike not routable
1. In Hiking, draw a hike of two points, then click a third in the middle of a big lake (more than 1 km from any path).
2. Undo; Redo; then drag the third point back onto a trail.
3. Clear, move the map to another region, go offline and add two points; go online again.

**Expected:** 1: "Point 3 is more than 1000 m from a path" by that point on the map, in the panel and, on a phone, on the
hike's card; the points stay, the old line, its handles and its stats are gone, and Save is greyed. 2: Undo brings the line
and stats back and the message goes; Redo, the message again; the point dragged to a trail is routed and the message goes.
3: "The paths here could not be loaded. Are you online?" in the panel, by no point; online again, the line comes by itself.

### MH-21 Older Walter tab open
1. Open an old build of Walter in one tab, the current in another, then save a hike.

**Expected:** "Walter is open in another tab with an older version: reload or close that tab, then try
again", instead of waiting.

### MH-22 The panel looks like a stage's
**Needs:** a start station (e.g. Zürich HB).
1. Open a hike (e.g. `#hike=7.9218,46.6058/7.9614,46.585&name=Wengen to Scheidegg`) and scroll the panel down.
2. Save it, then look at it; press the pencil to edit it.
3. Tap **Add to calendar**, right of the Plan's title, once the Plan shows a day.

**Expected:** looking at a saved hike, the panel has a stage's look (02): the grip and × at its top, the name as
the title (its box only under the mouse, while typing or empty), four facts in a row, the stops as buttons, Elevation
and the rest as folding sections; a click on the grip folds it to its card on a wide screen too. The hike's actions
(the pencil, Hiked, export GPX, Flyover, share, delete, in this order, no Panorama) are in the mini dock below its panel (on a phone too, the
details a bottom sheet above it, PH-05). While drawing there's no export GPX or
share. The grip and × stay at the top as the panel scrolls. While
drawing, undo, reverse, clear and save / done are in the mode bar below the panel (on a phone above the dock), not in
the panel. Add to calendar is on the Plan's title row and puts the day in the calendar chosen in
Settings, as in SP-19, named after the hike.

### MH-23 Connections load when the hike opens (regression)
**Needs:** a start station (e.g. Zürich HB).
1. Open `#hike=7.9218,46.6058/7.9614,46.585&name=Wengen to Scheidegg` in a new tab (on a phone too).
2. Wait for the stops.

**Expected:** Stops (Wengen, Kleine Scheidegg), the Plan with its trips there and back show within seconds, and **Add to calendar**
on the Plan's title row is no longer greyed out. It must not stay at "looking for the stop…" / "Asking the timetable…": that was
the bug when a request the panel had cancelled was handed, cancelled, to its next lookup of the same URL.

### MH-24 Start from a station in town
**Needs:** a town with its station off the hiking trails (Bern: the station and the Gurten).
1. Draw new hike; click on the street in front of Bern station, then on the Gurten's summit.
2. Click on a street in a quarter a few hundred metres from any yellow trail, then move that point around.
3. Click in the middle of a long trail between two junctions.

**Expected:** 1: the start stays in front of the station and the line takes streets, and trails where they
go the same way, up the Gurten (about 4.5 to 5 km, not 8 km round on the trails alone). 2: the
point stays on the street it was put on, and the line goes along the streets to the trails. 3: the point stays where
it was clicked, not moved to a junction. The Time is the walking time, also on the streets. The note under the facts says
how much is on streets (about 1.5 to 3 km in 1, depending on where you click), nothing once every point is on a trail.

### MH-25 Close the loop
1. Draw new hike with three points along a valley.
2. Click **Close the loop** in the mode bar.

**Expected:** a fourth point on the start, the line routed back to it (the end flag on the start); Close the loop is
then disabled ("It ends where it starts"). It's disabled with fewer than two points. There's no Out and back button.

### MH-26 Add a point between two others
1. Draw new hike with two points a few km apart: a small dot sits halfway along the line.
2. Drag the dot onto another trail; then click (tap) the dot on one of the two legs.
3. Zoom out until the legs are short on the screen.

**Expected:** 2: a point is put between the two it lay between (not at the end), the line is routed through it, and
each leg gets its own dot; clicking a dot puts a point right there. Undo takes it out again. 3: the dots go when a
leg is shorter than about 50 px, and come back zooming in. Not while only looking at a saved hike.

### MH-27 The line follows a dragged point
1. Draw new hike with two points a few km apart.
2. Drag the end point slowly onto another trail, without letting go; then onto a field far from any path.
3. Let go on a trail. Then drag the dot halfway along the line and let go on a trail.

**Expected:** 2: while dragging, the line as it was fades and a dashed line, routed through where the point is now,
follows it within a second, with a white dot where the point will snap onto the trail; far from any path the last
dashed line stays. 3: on letting go the point sits on the snap dot, the dashed line stays (the old one faded) until
the line is routed again, then the line is solid and the dot gone. The same with the dot on the line (a new point).

### MH-28 The mode bar has at most 5 buttons on a row
Regression: a text in the mode bar or the mini dock ("Link copied") made its button's text wrap.
**Needs:** a desktop window, then a phone or device mode at 360, 411 and 600 px.
1. Draw a new hike (no points yet); look at Edit's bar at each width.
2. Open a stage (e.g. `#stage=2.12`) and click its share icon; look at the mini dock while "Link copied" (or
   "Copy failed") shows.

**Expected:** at every width up to 5 buttons are on one row and 6 or more on two, in lined-up columns (Edit's six 3 + 3; a stage's four
on one row), never under the dock, and the panel ends above them. Edit's has its buttons with their texts under the icons at every width, none cut.
The mini dock's buttons have their texts below the icons too; Share's says "Copied" (or "Copy failed") for 2 s, the
bar as tall as before.

### MH-29 Edit on a phone: the bottom row stays put (regression)
Regression: on a phone, drawing lifted the activity switch and 2D/3D (now both in the dock) up beside Edit's bar, and + and − showed there.
**Needs:** a phone, or device mode at 390 px (with touch, then without: a narrow window with a mouse).
1. Click the **My Hikes** tab on the right edge, then **+ New hike**.
2. Look at the bottom of the screen; leave with the panel's **×**.

**Expected:** Edit's bar just above the dock; the dock at the bottom, compact and centred,
as before drawing. After leaving, all is as it was.

### MH-30 The list of My Hikes
Needs: the Hiking activity; two saved hikes or more.
1. Click the **My Hikes** tab on the right edge.
2. Click a hike in the list; close its panel with **×**.
3. Click **+ New hike**, draw two points, leave with the panel's **×** (discard).
4. Click **Data** in the list's last line; press Escape twice.

**Expected:** the list in a drawer on the right, titled My Hikes: **+ New hike**, a **Show my hikes on the map** switch
(the same as the Layers drawer's Show my hikes: switching one switches the other), then every hike, the newest first, each
with its name, km · time · ascent and the day it was last saved; with none, "No hikes yet". The hikes show on the map
while the switch is on, and leave it when it's off, the list open or not. A hike clicked opens its own panel (as from the map or the results); closing it comes back to the
list, as does leaving a new hike. The last line says they're kept in this browser; its Data
link opens the Data dialog at **User data**, with Export… and Import…. The first Escape closes Data, the second the drawer. On a phone the drawer is most of the screen's width.

### MH-31 A point beside a street that leads nowhere (regression)
1. In Hiking, start a new hike near Thun: click at 46.735, 7.585, then at 46.725, 7.605 (lat, lon).
2. Undo, then click at 46.74, 7.57.

**Expected:** both times a line and stats (about 2.4 km, then about 5.1 km), no "No path leads to point 1"; the first point
lands on a street that connects, a few dozen metres from the click.

### MH-32 The reminder to save a copy
Needs: a fresh profile, the Hiking activity, in a browser (not the Android app).
1. Save two hikes and open the My Hikes drawer; save a third and look again.
2. Tap **Save a copy**. Reload and open the drawer.
3. Reset (☰ Walter → Data), save three hikes again and close the reminder with its **×**; reload.
4. Import the file of step 2; then save five more hikes.

**Expected:** 1: nothing with two; with three, "Your 3 hikes are only in this browser." ("on this phone" on a touch screen) over the list. 2: the
same file as Data's Export… is saved, the reminder goes and stays away. 3: it stays away too. 4: the imported hikes bring no reminder; the
fifth new one does, "5 of your hikes are only …".
