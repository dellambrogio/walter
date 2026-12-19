# 10 Look at

The view from a point (dock → App menu → **Look at**): click where you'd stand, then what you look at; the map turns
to eye level there, with the names of the peaks that can be seen.

### LA-01 The tile
1. Open the App menu in the dock, in Hiking; then in Winter hiking. Open **Layers** → Weather.
2. In a custom preset made before Look at existed, open the Presets editor.
3. In a custom preset that had Look at in a folder (before it moved to the App menu), open the dock and the editor.

**Expected:** in both, **Look at** (an eye) is the App menu's first tile, before Presets; Weather holds only
layers, no Look at. The older custom preset has Look at off: its editor shows it under **Actions** unticked (not
under Not in this preset), and ticking it adds it to the App menu. The one that had it in a folder has it in the App
menu and ticked under Actions, its folder without it.

### LA-02 Picking
1. **Look at**. Click a stage line on the map.
2. Zoom in and click about 100 m from that point; then click a point a few km away.

**Expected:** the bar (top right) says "Click where you'd stand", with Cancel; the App menu carries its dot ("App menu:
looking"). The first click puts a person marker there, and the stage's panel doesn't open; the bar says "Click what
you look at". The close click is refused ("A little further: at least 200 m…"); the far one puts a target marker and
the view opens.

### LA-03 Leaving while picking
1. Start Look at, place the first point, press Escape.
2. Start it again, then **Cancel**. Start it again, then **Draw new hike**.

**Expected:** each time the bar and markers go and the map is as it was; Draw new hike leaves Look at. While drawing,
the App menu's Look at is greyed out and does nothing (Edit mode, MD-02): leave drawing first.

### LA-04 The view from Niesen
Needs: a window in landscape (wider than tall).
1. Look at: stand on the summit of Niesen (above Lake Thun), look at the Eiger.

**Expected:** the map flies down to the summit at eye height, aerial photos in 3D, facing the Eiger (east): Lake
Thun on the left, the Eiger, Mönch and Jungfrau on the skyline, the target marker on the Eiger. The bar says
"Look at 28 km E", Move, Back. Within a second or two the peaks' names appear: "Eiger 3970 m · 28 km" highlighted,
Mönch, Jungfrau, Finsteraarhorn, Schreckhorn…, none overlapping, each on a thin line down to its summit. Compared
with a panorama of Niesen (e.g. the summit's board), the names match the summits.

### LA-05 Turning
1. In the view, drag left and right, up and down; then use the arrow keys.
2. Try to zoom (scroll, double-click) and to pan.

**Expected:** dragging turns the view around the standing point (the scene follows the mouse), up/down tilts it
(never above level); the arrow keys turn it by steps; the labels follow without lag. Zoom and pan do nothing.

### LA-06 Move and Look
1. In the view, **Move**. Drag the person marker a few km; drag the target marker next to it (closer than 200 m).
2. **Look**.

**Expected:** Move shows the map from above with both markers; dragging a marker moves it, not the map; the too-close
drop is refused ("At least 200 m apart") and the marker goes back. Look opens the view from the new point, with its
own labels.

### LA-07 Back puts everything back
1. With the map in 2D, light base map, trails on: Look at somewhere, then **Back** (or Escape).
2. The same with the map in 3D.

**Expected:** the map returns exactly where it was: centre, zoom, bearing, tilt, 2D or 3D (3D with its usual
exaggeration), the base map and overlays as chosen; markers and bar gone; zoom and pan work again. The link and the
settings never showed the view (no aerial or 3D kept in the link during or after).

### LA-08 Reload
1. In the view, reload the page.

**Expected:** the map as before Look at: nothing of it is kept in the link or the browser.

### LA-09 Phone
Needs: phone or device mode 360 × 740.
1. Tap Look at, tap a summit, tap a peak; drag with one finger.

**Expected:** the bar fits the width ("Tap where you'd stand"); the view is the map's usual height of field (narrower
across in portrait) with fewer labels; one finger turns it.
