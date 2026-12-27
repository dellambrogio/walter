# 16 Panorama

A panel onto the view from a point (an open ski trail's or saved hike's mini dock → **Panorama**): click the map and a panel opens with the view from
there, at eye level, drawn by a map of its own: the aerial photos alone on the 3D terrain, the peaks seen named. The main map stays as it is, with a marker showing which way the panorama faces.

### PA-01 Opening and picking
1. Look at the dock, in Hiking. Open a stage (e.g. `#stage=1.05`) and look at its mini dock; then open a saved hike in My Hikes and look at its.
2. **Panorama** in the mini dock. Click a stage line on the map (say on the slope below Männlichen, above Wengen).

**Expected:** no Panorama in the dock; **Panorama** (a window onto mountains) is in the saved hike's mini dock
(a ski trail's too), not in the stage's. After picking it, the bar (top
right) says "Click where the panorama looks from", with Cancel; the mini dock's Panorama shows pressed ("Close panorama").
The click doesn't open the stage's panel: the Panorama panel opens instead (top right; on a phone at the bottom), headed
"Panorama" and nothing more (no height, no facing, no hint, no credits). The view is at eye height: sky above, the
ground below, not inside the hill. Within a few seconds the peaks' names appear and the view turns to face the one
that stands out (from Männlichen: Eiger, Mönch and Jungfrau), the names matching the summits. On the main map, a
person marker at the point with a pale wedge pointing the way the panorama faces.

### PA-02 Turning and zooming
1. In the panorama's view, drag left and right, up and down.
2. Click into the view, press the arrow keys, then + and −. Scroll the wheel over the view.
3. Press **‹** and **›** at the view's bottom right.

**Expected:** dragging turns the view (the scene follows the pointer at about two thirds of its pace: a drag across the whole view turns about
40°; regression: a small drag once spun it round), up and down tilt it much more slowly (the far peaks move about an eighth as far as
the pointer), never above level nor
further down than about 60° below it; the arrow keys turn by 5°, + and the wheel forward look nearer (narrower),
− and the wheel back wider; ‹ and › turn 45°. The wedge on the main map turns with the view
and narrows or widens with it. The main map doesn't move meanwhile, nor scroll with the wheel over the panel.

### PA-03 Moving the point
1. With the panorama open, click another point on the main map, a few km away (e.g. near Jungfraujoch).
2. Drag the person marker to another point a few km away and drop it; then drag it a little and press Escape
   before dropping (or, on a touch screen, let the gesture be cancelled).

**Expected:** the marker moves there and the panorama's view moves to the new point at eye height, its height and
peaks those of the new place; it keeps facing the way it faced (and its tilt and width), not turning to a peak. Nothing under the click opens
(no stage, webcam or place panel). Dragging, the marker follows the pointer (a grab cursor over it) and the main map
doesn't pan; the panorama moves only once it's dropped, as for a click, facing the same way. A cancelled drag puts the marker back, and the
panorama and the panel behind it stay open (regression: Escape closed them both).

### PA-04 Closing
1. Open the panorama at a point from a ski trail's mini dock; press Escape, then Escape again.
2. Open it again; press **×**. Open it again; press **Panorama** in the mini dock (**Close panorama**).
3. Open it, and while it waits for the first click, press **Cancel**.

**Expected:** the first Escape closes the panorama only, the trail's panel stays (regression: it closed too); the second
closes the trail's panel. Each time the panorama's panel, the bar and the marker go, the main map is as it was (its camera, layers and 3D
unchanged), and a click on the map opens what's under it again. No errors in the console.

### PA-05 From a viewpoint
Needs: Places → Viewpoints on.
1. Click a viewpoint without photos (e.g. Hörnli, `#map=15/47.37092/8.94174`). Drag its view.
2. Click a viewpoint with photos (e.g. by the Rhone glacier, `#map=16/46.57865/8.3864`); in the mini dock, press **Photos**, then **Panorama**.
3. On a phone, click a viewpoint without photos, then raise its card.

**Expected:** the mini dock has **Panorama** and **Photos**, the one shown pressed, and the panel shows it: the panorama first, with photos or
without; without any, "No photos" is greyed out. The panorama opens on the best view (from Hörnli south, to the Alps), whichever way the map is turned. Its peaks are named and a wedge on the viewpoint turns with the view; with the photos
there's no wedge. On a phone the card opens alone, the view there once it's raised. Other places (a fountain, a hut) have no
Panorama.

### PA-09 A viewpoint full screen
Needs: Places → Viewpoints on.
1. Click Hörnli (`#map=15/47.37092/8.94174`), then **Full screen** in the mini dock. Drag the view, and press **‹** and **›**.
2. Press Shift and each arrow key: the panorama turns or tilts by 5°. Click **East**, then press the up arrow key, then **D**, then Shift and **D** (as Shift and the right arrow). Click the minimap in another part of the country.
3. Press Escape once, then once more. Open it again and click **Go there**.
4. Click the viewpoint by the Rhone glacier (`#map=16/46.57865/8.3864`), then **Full screen**, then Escape. Press **Photos** in the mini dock, then **Full screen**, **›** and **‹**, then Escape.
5. Open Hörnli full screen again and wait for the purple eyes in the view. Hover one, turn the view, then click one.

**Expected:** as a webcam full screen (MP-12): the panorama fills the window, the name, height and credit at the top left, the minimap,
the four directions with the closest viewpoint at least 1 km that way, **Go there** and **×**. Each viewpoint opens on its own
best view, level and at the usual zoom, however the one before was turned. The first Escape closes the full screen only, the panel and the map on the last viewpoint; the second the panel.
By the Rhone glacier it opens on what the panel shows: the panorama, then the photos, one at a time, whole, with its number, author and licence under the name.
There's no switch between them full screen.
No button covers another, also on a phone.
The purple eyes (they may pass under the buttons) are the other viewpoints in sight, up to 15 km: they stay on their place as the view turns, show name and distance on
hover, and a click opens that viewpoint's panorama, on its own best view.

### PA-06 Excluded by the other tools
1. In Hiking, open a saved hike and its panorama; look for the **My Hikes** tab on the right edge. Close the panorama and the hike, then
   **My Hikes** → **+ New hike**. While drawing, look at the dock and the mode bar.
2. Open a stage's **Flyover** (on a phone **Preview**, then look at the dock and the mode bar).

**Expected:** with the panorama open the right edge's tabs (Layers, Legend, My Hikes) stay beside it on a computer, as with any panel (on a phone they're hidden, and back once
all is closed); while drawing and in Preview there's no Panorama anywhere (the mini dock
gives way to the mode's bar). No **Look at** anywhere: not in the dock, not in the Activities editor's actions.

### PA-07 The aerial photos alone
1. On the main map have Winter as base map, Webcams and Public transport stops on, and open the panorama near
   Grindelwald, facing the village.
2. With the panorama open, switch Webcams off and on; open a stage (its line drawn); change the hour of the light in
   the calendar; switch the main map's base map to National.
3. Switch the main map to 2D.

**Expected:** the panorama shows the aerial photos on the terrain, nothing else of the main map's: no webcams, stops,
trails or stage line, and no errors in the console (known warnings, not a failure:
`Image "…" could not be loaded`, as the main map draws its icons when first needed, and the base map's own `Expected value to be of
type number, but found null`). The hour of the light shows in the panorama within about half a
second, without the view moving; the layers switched and the main map's base map don't change it. In 2D on the main
map the panorama stays in 3D at eye level.

### PA-08 No choices in the panel
1. Open the panorama.

**Expected:** under the view no base maps and no Layers switch: the panel is the title, the ×, and the view with its
peaks' names and the round frosted-glass ‹ › buttons, bottom right.
