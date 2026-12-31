# 16 Panorama

The view from a point: **Panorama** in a ski trail's whole card, then a point picked on the map; or the card of a viewpoint (Layers → Viewpoints). It's at eye level, a map of its own: the aerial photos alone on the 3D terrain, the peaks seen named. The main map stays as it is, with a marker showing which way the panorama faces.

### PA-01 Opening and picking
1. In Cross-country skiing, open a ski trail, whole; **Panorama**. Click a point on the map, on another ski trail's line.
2. Look for Panorama in a hike's, a ride's and a saved hike's whole card.

**Expected:** a notice says "Click where the panorama looks from" ("Tap" on a phone, where the card makes room for the map), with Cancel.
The click doesn't open the other trail: the panorama opens instead, headed
"Panorama" and nothing more. The view is at eye height: sky above, the
ground below, not inside the hill. Within a few seconds the peaks' names appear and the view turns to face the one
that stands out (from around Grindelwald: Eiger, Mönch and Jungfrau), the names matching the summits. On the main map, a
person marker at the point with a pale wedge pointing the way the panorama faces. 2: only ski trails have it.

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
1. Open the panorama from a ski trail's whole card (Cross-country skiing → a ski trail, whole → **Panorama** → click a point on the map — not a viewpoint's card, which is fixed there). Click another point on the main map, a few km away (e.g. near Jungfraujoch).
2. Drag the person marker to another point a few km away and drop it; then drag it a little and press Escape
   before dropping (or, on a touch screen, let the gesture be cancelled). Drag with the real mouse or the browser tool's own drag:
   events made in a script (`dispatchEvent`) can't start this drag; with no other way, say it couldn't be checked, not that it failed.

**Expected:** the marker moves there and the panorama's view moves to the new point at eye height, its height and
peaks those of the new place; it keeps facing the way it faced (and its tilt and width), not turning to a peak. Nothing under the click opens
(no trail, webcam or place). Dragging, the marker follows the pointer (a grab cursor over it) and the main map
doesn't pan; the panorama moves only once it's dropped, as for a click, facing the same way. A cancelled drag puts the marker back, and the
panorama and the card behind it stay open (regression: Escape closed them both).

### PA-04 Closing
1. Open the panorama at a point from a ski trail's card; press Escape, then Escape again.
2. Open it again; close it with **×** (on a phone its handle, or Back).
3. Open it, and while it waits for the first click, press **Cancel**.

**Expected:** the first Escape closes the panorama only, the trail's card stays (regression: it closed too); the second
closes the trail. Each time the panorama, the notice and the marker go, the main map is as it was (its view, layers and 3D
unchanged), and a click on the map opens what's under it again. No errors in the console.

### PA-05 A viewpoint
**Needs:** Layers → Viewpoints on.
1. Open `#activity=hiking&map=15/47.37092/8.94174&base=light&ov=viewpoints` and click Hörnli. Drag its view.
2. On a phone, tap one near the bottom of the map; drag the panorama sideways; drag the card's handle down.

**Expected:** a card as a webcam's (MP-01): "Viewpoint · 1'133 m", Hörnli, the panorama from edge to edge, its links (Website ↗, Wikipedia ↗) if it has any and © OpenStreetMap contributors ↗; no photos. It opens on the best view (from Hörnli south, to the Alps), whichever way the map is turned. Its peaks are
named and a wedge on the viewpoint turns with the view. 2: the map moves so that the viewpoint is above the card; the view turns, the card stays; then closed at once.

### PA-09 A viewpoint full screen
**Needs:** Layers → Viewpoints on.
1. Click Hörnli (`#map=15/47.37092/8.94174`), then its full screen button. Drag the view, and press **‹** and **›**.
2. Press Shift and each arrow key: the panorama turns or tilts by 5°. Click **East**, then press the up arrow key, then **D**, then Shift and **D** (as Shift and the right arrow). Click the minimap in another part of the country.
3. Press Escape (on a phone Back) once, then once more. Open it again and click **Go there** (on a phone the pin).
4. Click the viewpoint by the Rhone glacier (`#map=16/46.57865/8.3864`), full screen, then Escape.
5. Open Hörnli full screen again and wait for the purple eyes in the view. Hover one, turn the view, then click one.

**Expected:** as a webcam full screen (MP-12): the panorama fills the window, the name, height and credit at the top left, the minimap,
the four directions with the closest viewpoint at least 1 km that way, **Go there** and **×**. Each viewpoint opens on its own
best view, level and at the usual zoom, however the one before was turned. The first Escape closes the full screen only, its card and the map on the last viewpoint; the second the card.
By the Rhone glacier too it's the panorama, with no photos.
No button covers another, also on a phone.
The purple eyes (they may pass under the buttons) are the other viewpoints in sight, up to 15 km: they stay on their place as the view turns, show name and distance on
hover, and a click opens that viewpoint's panorama, on its own best view.

### PA-07 The aerial photos alone
1. On the main map have the Winter base map, Webcams and Public transport on, and open the panorama near
   Davos, facing the village.
2. With the panorama open, switch Webcams off and on, switch the main map's base map to National map, and 3D on and off.

**Expected:** the panorama shows the aerial photos on the terrain, nothing else of the main map's: no webcams, stops or
trails, and no errors in the console (known warnings, not a failure:
`Image "…" could not be loaded`, and the base map's own `Expected value to be of
type number, but found null`). What's switched on the main map doesn't change it, and it stays in 3D at eye level. No layers and no base maps to pick in it.
