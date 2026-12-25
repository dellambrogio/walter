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
2. Open it again; press **×**. Open it again; press **Panorama** in the mini dock (**Close panorama**).
3. Open it, and while it waits for the first click, press **Cancel**.

**Expected:** each time the panel, the bar and the marker go, the main map is as it was (its camera, layers and 3D
unchanged), and a click on the map opens what's under it again. No errors in the console.

### PA-05 From a viewpoint
Needs: Places → Viewpoints on.
1. Click a viewpoint on the map (e.g. one above Lake Thun).

**Expected:** the mini dock below its panel has **See the view**; pressing it closes the place's panel and opens the panorama at
the viewpoint. Other places (a fountain, a hut) have no such button.

### PA-06 Excluded by the other tools
1. In Hiking, open a saved hike and its panorama; look for the **My Hikes** tab on the right edge. Close the panorama and the hike, then
   **My Hikes** → **+ New hike**. While drawing, look at the dock and the mode bar.
2. Open a stage's **Preview**, then look at the dock and the mode bar.

**Expected:** with the panorama open the right edge's tabs (Layers, Legend, My Hikes) are hidden, as with any panel, and back once
all is closed; while drawing and in Preview there's no Panorama anywhere (the mini dock
gives way to the mode's bar). No **Look at** anywhere: not in the dock, not in the Activities editor's actions.

### PA-07 The aerial photos alone
1. On the main map have Winter as base map, Webcams and Public transport stops on, and open the panorama near
   Grindelwald, facing the village.
2. With the panorama open, switch Webcams off and on; open a stage (its line drawn); change the hour of the light in
   the calendar; switch the main map's base map to National.
3. Switch the main map to 2D.

**Expected:** the panorama shows the aerial photos on the terrain, nothing else of the main map's: no webcams, stops,
trails or stage line, and no warnings in the console. The hour of the light shows in the panorama within about half a
second, without the view moving; the layers switched and the main map's base map don't change it. In 2D on the main
map the panorama stays in 3D at eye level.

### PA-08 No choices in the panel
1. Open the panorama.

**Expected:** under the view no base maps and no Layers switch: the panel is the title, the ×, and the view with its
peaks' names and the round frosted-glass ‹ › buttons, bottom right.
