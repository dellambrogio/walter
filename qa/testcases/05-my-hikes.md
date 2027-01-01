# 05 My Hikes

Your own hikes, drawn on the map: Hikes → **My Hikes** has the list and **New hike**.

**Needs:** all of them, the **Hiking** activity: in winter a fresh profile opens in Winter hiking, whose My Hikes can't draw (it draws on the summer trails).

### MH-30 The list of My Hikes
**Needs:** no hikes of your own, a file exported from another browser (SD-06).
1. Hikes → **My Hikes**.
2. **New hike**, add two points, **Save**, close it.
3. **New hike** again, add two points, **Cancel**.
4. Open the saved one, mark it as hiked, close it.
5. Delete it, then **Import** the file.
6. Look at **Favourites**, then switch to Winter hiking, then to Cycling, with My Hikes picked.

**Expected:** 1: it says there are none, with New hike and Import. 2: the map to draw on; then the hike's card; closed, the list with it. 3: it asks before it's lost, then the list again.
4: it's under Hiked. 5: the file's hikes are listed at once, with how many were imported. 6: no hikes of your own among them; Winter hiking has the list, but to draw it says to switch to Hiking; Cycling has no My Hikes and shows All.

### MH-01 Start drawing
1. **My Hikes** → **New hike**.

**Expected:** a card "New hike" with **Cancel** at its top, a hint to add points on the map (the line follows the hiking trails; how to move and remove a point; "Click" with a mouse, "Tap" on a phone), the tools **Undo**, **Redo**, **Reverse**, **Loop** and **Clear**, each with its text whole at 360 px,
and **Save**, greyed out. With a mouse the cursor over the map is a (+). No weather and no trains: they're for Plan.

### MH-02 Add points, line along the trails
1. Click the map at two places on hiking trails a few km apart.
2. Click a third place.

**Expected:** the start has a green ▶, the end a chequered flag; the line follows the trails and the points
snap onto the nearest point of a trail (not a junction further along it); the hint goes; walking, long, up and down and, in the whole card, the profile
appear; they and the line dim while the line is routed again. Clicking doesn't open a hike or a webcam that's there.

### MH-03 The name
1. After MH-02 save it and look at its name; edit it and move the end point to another village; **Done**.
2. In its whole card type a name in **Name**, press Enter; reload and open it again.
3. Empty the field and leave it.

**Expected:** 1: it's named from where it starts and ends (place, peak or hut names, else the nearest stop), and the name changes when the ends move. 2: the typed name is kept at once (no Edit needed), also in the list and on the map, and stays when the ends move. 3: the automatic name again.

### MH-05 Move and remove points
1. While drawing, with a mouse: hover a point: the cursor is a hand; hold Alt: it's a (−).
2. Drag a point to another trail.
3. Alt+click a middle point.
4. Click a point without Alt.
5. Right-click a middle point: a small menu names it (`Point 2 of 4`, Start, End) with **Remove point**. Click the map
   beside it; then open it again and press **Remove point**.

**Expected:** the line is routed again after the drag and after the removal; a plain click on a point doesn't
remove it or add one; the map doesn't pan while dragging a point. The click beside the menu only closes it (no point
added); Remove point removes it. By touch: PH-09.

### MH-06 Undo, Redo, Reverse, Clear
1. With 3+ points, move a middle point, then **Undo**, then **Redo**.
2. **Reverse**, then **Clear**, then **Undo** twice.
3. Ctrl+Z, Ctrl+Shift+Z (⌘ on a Mac).

**Expected:** Undo puts back the change before, whatever it was: the moved point goes back where it was (not the last
point dropped), Redo moves it again; Reverse swaps start and end and the line's direction (up and down
swap); Clear empties it and the hint is back, and Undo brings all the points back, then undoes the Reverse. The keys
do the same. Undo is greyed out with nothing to undo, Redo with
nothing undone (and after a new change), Clear with no points, Reverse with fewer than two.

### MH-25 Close the loop
1. Draw a new hike with three points along a valley.
2. Click **Loop**.

**Expected:** a fourth point on the start, the line routed back to it (the end flag on the start); Loop is
then greyed out, as it is with fewer than two points.

### MH-07 Save
1. Draw a hike, click **Save**.

**Expected:** the drawing goes and the hike's card is there to look at; the hike is on the map and in the list of My Hikes. Save is greyed out with fewer than two points.

### MH-09 Open a saved hike
1. Close the card. Click the hike on the map.
2. Close it, open another from the list of My Hikes.
3. In a wide window open a hike of Hikes, a ride's stage and the drawn hike, one after the other.

**Expected:** each opens in the same card, the map going to it: My Hikes, the name, the figures, **Choose a day** or **Plan for** the day, Edit and Share; whole also Mark as hiked, Fly along it, Export GPX, Delete, the closures, the profile, Stops and Name. Swiped down, or ×, closes it.

### MH-08 The stops of a hike
**Needs:** a start station.
1. In a saved hike's whole card, look at **Stops**; pick another one at its start.
2. Close it, open it again; plan it and look at Travel.
3. Data → Your data → **Export**; **Import** the file in another browser and open the hike.

**Expected:** 1: up to a few stops at each end, each with its walk along the paths, the quickest first; the one picked shows on the map. 2: the pick is kept, and the trains go to it. 3: it came along.

### MH-11 Edit, Done
1. Open a saved hike, tap **Edit**. Tap **Done** without a change.
2. **Edit**, move a point, **Done**.

**Expected:** the same card with the tools in it, "My Hikes · editing", then "not saved yet" after the move, its figures following the line; Done saves and goes back to looking at it. Done without changes just stops editing.

### MH-12 Edit, Cancel
1. Edit a saved hike, move and add points, use the tools; on a phone swipe the card down.
2. Tap **Cancel**; then the same with Escape.

**Expected:** the swipe doesn't leave it; Cancel and Escape go back to it as saved, points and line, without asking.

### MH-13 Leaving unsaved work asks first
1. Draw two points of a new hike, then **Cancel**.
2. Say no in the browser's question; then Cancel again and say yes.
3. Start another without any point and Cancel.

**Expected:** "Discard the unsaved hike?"; no keeps the drawing, yes drops it. A new hike
with no points closes without asking.

### MH-14 Picking on the map replaces a hike being looked at
1. Open a saved hike (not editing), then click a hike, a webcam, a place or a closure on the map.
2. Edit it and click a hike's line.

**Expected:** 1: what's picked takes its place without asking; 2: a point is added
instead and the hike stays.

### MH-15 Export GPX
1. Name a hike `Ëiger & co`, tap **Export GPX** in its whole card.

**Expected:** a `.gpx` downloads, named after the hike without unsafe characters; it opens in a GPX viewer
with the name and the track with elevations.

### MH-16 Share a hike
1. Tap **Share** on a saved hike.
2. Open the link in a private window.
3. Tap **Save** there.
4. Block the clipboard and share again (a computer).

**Expected:** the share sheet on a phone, else "Link copied"; the link has `#hike=lon,lat/…`
and `&name=` only for a typed name; it opens the hike as a new one, drawn, the map on it, routed
again; saving keeps it in that browser. 4: the link in a field, to copy by hand.

### MH-17 Broken share link
1. Open `#activity=hiking&hike=7.9,46.6` (one point) and `#activity=hiking&hike=abc,def/1,2`.

**Expected:** no hike; the page opens as usual.

### MH-18 Delete
1. Open a saved hike, **Delete**, Cancel in the question; then again, OK.

**Expected:** `Delete “<name>”?`; OK removes it from the map and the list, and closes its card.

### MH-19 My Hikes on the map, on or off
**Needs:** no hikes of your own, a file exported from another browser.
1. In Hiking, open Layers.
2. Hikes, **My Hikes**, **Import** the file, look at the map where its hikes are.
3. In My Hikes switch **Show on the map** off, look at the map, open Layers.
4. Tap **My Hikes** there.
5. Switch it off, reload. Open a hike from the list.
6. Layers in Cycling.

**Expected:** 1: no My Hikes tile. 2: they're on the map, dashed. 3: gone from the map; Layers has the tile, off. 4: back on the map, and on in the list too. 5: still off; the one open shows all the same. 6: no tile.

### MH-20 Hike not routable
1. In Hiking, draw a hike of two points, then click a third in the middle of a big lake (more than 1 km from any path).
2. Undo; Redo; then drag the third point back onto a trail.
3. Clear, move the map to another region, go offline and add two points; go online again.

**Expected:** 1: "Point 3 is more than 1000 m from a path" by that point on the map and in the
card; the points stay, the old line and its figures are gone, and Save is greyed out. 2: Undo brings the line
and figures back and the message goes; Redo, the message again; the point dragged to a trail is routed and the message goes.
3: "The paths here could not be loaded. Are you online?", by no point; online again, the line comes by itself.

### MH-21 An older Walter open in another tab
1. Open an old build of Walter in one tab, the current in another, then save a hike.

**Expected:** "Walter is open in another tab with an older version: reload or close that tab, then try
again", instead of waiting.

### MH-24 Start from a station in town
**Needs:** a town with its station off the hiking trails (Bern: the station and the Gurten).
1. Draw a new hike; click on the street in front of Bern station, then on the Gurten's summit.
2. Click on a street in a quarter a few hundred metres from any yellow trail, then move that point around.
3. Click in the middle of a long trail between two junctions.

**Expected:** 1: the start stays in front of the station and the line takes streets, and trails where they
go the same way, up the Gurten (about 4.5 to 5 km, not 8 km round on the trails alone). 2: the
point stays on the street it was put on, and the line goes along the streets to the trails. 3: the point stays where
it was clicked, not moved to a junction. The note in the whole card says
how much is on streets (about 1.5 to 3 km in 1), nothing once every point is on a trail.

### MH-26 Add a point between two others
1. Draw a new hike with two points a few km apart: a small dot sits halfway along the line.
2. Drag the dot onto another trail; then click (tap) the dot on one of the two legs.
3. Zoom out until the legs are short on the screen.

**Expected:** 2: a point is put between the two it lay between (not at the end), the line is routed through it, and
each leg gets its own dot; clicking a dot puts a point right there. Undo takes it out again. 3: the dots go when a
leg is shorter than about 50 px, and come back zooming in. Not while only looking at a saved hike.

### MH-27 The line follows a dragged point
1. Draw a new hike with two points a few km apart.
2. Drag the end point slowly onto another trail, without letting go; then onto a field far from any path.
3. Let go on a trail. Then drag the dot halfway along the line and let go on a trail.

**Expected:** 2: while dragging, the line as it was fades and a dashed line, routed through where the point is now,
follows it within a second, with a white dot where the point will snap onto the trail; far from any path the last
dashed line stays. 3: on letting go the point sits on the snap dot, the dashed line stays (the old one faded) until
the line is routed again, then the line is solid and the dot gone. The same with the dot on the line (a new point).

### MH-31 A point beside a street that leads nowhere (regression)
1. In Hiking, start a new hike near Thun: click at 46.735, 7.585, then at 46.725, 7.605 (lat, lon).
2. Undo, then click at 46.74, 7.57.

**Expected:** both times a line and figures (about 2.4 km, then about 5.1 km), no "No path leads to point 1"; the first point
lands on a street that connects, a few dozen metres from the click.

### MH-33 Plan one of My Hikes
**Needs:** a start station, a drawn hike.
1. Open it, tap its main button, all four steps.
2. Tap **Explore**, **Edit**, **Reverse**, **Done**, then its main button.
3. Reload.
4. Open it on the map, **Delete** it, open Plan.

**Expected:** 1: the same as for another hike, with its name in place of from where to where; the connections come within seconds (regression: a link to a hike stayed at looking for the stop); in winter Go? has the snow on its way too. 2: the plan goes the other way round, at the same step. 3: it's still there. 4: Plan is empty.
