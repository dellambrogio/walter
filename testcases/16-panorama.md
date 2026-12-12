# 16 Panorama

A panel onto the view from a point (dock → App menu → **Panorama**): click the map and a panel opens with the view from
there, at eye level, drawn by a map of its own: a base map of its own choosing with the main map's layers on the 3D
terrain, the peaks seen named. The main map stays as it is, with a marker showing which way the panorama faces.

### PA-01 Opening and picking
1. Open the App menu in the dock, in Hiking.
2. **Panorama**. Click a stage line on the map (say on the slope below Männlichen, above Wengen).

**Expected:** **Panorama** (a window onto mountains) is in the App menu, after Look at. After picking it, the bar (top
right) says "Click where the panorama looks from", with Cancel; the App menu carries its dot ("App menu: panorama open").
The click doesn't open the stage's panel: the Panorama panel opens instead (top right; on a phone at the bottom), headed
"Panorama" and nothing more (no height, no facing, no hint, no credits). The view is at eye height: sky above, the
ground below, not inside the hill. Within a few seconds the peaks' names appear and the view turns to face the one
that stands out (from Männlichen: Eiger, Mönch and Jungfrau), the names matching the summits. On the main map, a
person marker at the point with a pale wedge pointing the way the panorama faces.

### PA-02 Turning and zooming
1. In the panorama's view, drag left and right, up and down.
2. Click into the view, press the arrow keys, then + and −. Scroll the wheel over the view.
3. Press **‹** and **›** at the view's bottom right.

**Expected:** dragging turns the view (the scene follows the pointer), up and down tilt it, never above level nor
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
doesn't pan; the panorama moves only once it's dropped, as for a click, facing the same way. A cancelled drag puts the marker back.

### PA-04 Closing
1. Open the panorama at a point; press Escape.
2. Open it again; press **×**. Open it again; open the App menu and press **Close panorama**.
3. Open it, and while it waits for the first click, press **Cancel**.

**Expected:** each time the panel, the bar and the marker go, the main map is as it was (its camera, layers and 3D
unchanged), and a click on the map opens what's under it again. No errors in the console.

### PA-05 From a viewpoint
Needs: Places → Viewpoints on.
1. Click a viewpoint on the map (e.g. one above Lake Thun).

**Expected:** its panel has **See the view from here**; pressing it closes the place's panel and opens the panorama at
the viewpoint. Other places (a fountain, a hut) have no such button.

### PA-06 Excluded by the other tools
1. Open the panorama, then start **Look at** from the App menu.
2. Open the panorama, then **Draw new hike**. While drawing, open the App menu.
3. Open a stage's **Preview**, then open the App menu.

**Expected:** Look at and Draw close the panorama; while drawing and in Preview the App menu's Panorama is greyed out
and does nothing. Starting the panorama while Look at is on leaves Look at.

### PA-07 The main map's layers
1. On the main map have Webcams and Public transport stops on, and open the panorama near Grindelwald, facing the
   village (Layers on).
2. With the panorama open, switch Webcams off and on; open a stage (its line drawn); change the hour of the light in
   the calendar; switch the main map's base map to National.
3. Switch the main map to 2D.

**Expected:** the panorama shows the main map's layers on its own base map and terrain: the webcams' and stops' symbols
(none missing, no "could not be loaded" warnings in the console), the stage's line. Each change shows in the panorama
within about half a second, without the view moving; the main map's base map doesn't change the panorama's. In 2D on
the main map the panorama stays in 3D at eye level. Lift cables, the sea of fog and 3D vehicles (drawn by deck.gl)
aren't in the panorama.

### PA-08 What the panorama shows, chosen in its panel
1. With the main map on Winter and Webcams on, open the panorama (no choice made before: Settings → Delete my data, or
   walter.panorama not in Stored data).
2. Pick the **Winter** thumbnail under the view, then **Grey**.
3. Switch **Layers** off (the last tile of the row); switch it on again.
4. Pick Grey, close the panorama, reload the page and open it again.

**Expected:** under the view one row: Light, National, Winter, Grey and Aerial (each a tile of that map), the chosen
one ringed in red with a ✓, then after a thin line the Layers tile (a layers glyph over a small switch, red when on).
No "As map" choice. It starts at Aerial, Layers on. Each base map shows in the panorama only: the main map stays on
Winter. Layers off, the webcams, trails and stops go from the panorama (not from the main map), the base map and the
light of the hour stay; on again, they're back. Each change shows at once, the view not moving. After the reload the
panorama opens on Grey again (kept in this browser, listed in Settings → Stored data as walter.panorama). On the view only
the round frosted-glass ‹ › buttons, bottom right.
