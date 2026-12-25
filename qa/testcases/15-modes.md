# 15 Modes

Walter is in one mode at a time: **Navigation** (the default: browsing, as always), **Edit** (drawing a hike) and
**Preview** (a route's day played along in 3D). Edit shows its tools in a mode bar below the panel; Preview its
name, its buttons and × to leave in one above the dock. In Navigation the same bar is an open stage's, trail's or saved hike's mini dock: its actions (a
stage's star, share, clone, Preview and Panorama; a trail's share, Preview and Panorama; a hike's pencil, Preview, Panorama, export, share and delete), no
name and no ×. Drawing itself is in 05; these cases cover the modes.

### MD-01 Navigation's bar is a stage's mini dock
1. Open Walter, open a webcam.
2. In Hiking, open a stage (e.g. `#stage=1.05&activity=hiking`), then close it. Open it again and press **Escape**.
3. On a phone, open the stage again.

**Expected:** the webcam's bar, below its panel, has Full screen and its page, icons with their text below. With the stage open, a bar just below its panel, as wide: Favourite, Share, Clone,
Preview, Calendar, SchweizMobil ↗, each an icon with its text below (no name, no ×; in Winter hiking no Clone); the panel's toolbar has only its ×. Closing the stage (× or Escape) takes the bar away. On a phone the
bar is above the dock too, the stage's details its summary card above the bar (PH-05), nothing covered. Drawing or previewing, the mode's own bar
replaces it.

### MD-02 Edit's bar
1. In Hiking (Winter hiking has no New hike), **My Hikes** (its tab on the right edge) → **+ New hike**. Click three points.
2. Look at the dock and the bar.
3. Press **Escape**; confirm "Discard the unsaved hike?".

**Expected:** a bar just below the panel, as wide (on a phone above the dock): Undo, Redo, Reverse, Loop, Clear, Save (purple), each with its text, no name and no ×. The My Hikes panel has no
drawing buttons of its own, and no Panorama anywhere while drawing. Escape leaves Edit (asking
first, as the panel's × would); the bar goes.

### MD-03 Preview a stage
**Needs:** a start station (e.g. Zürich HB).
1. Open Via Alpina stage 5 (`#stage=1.05`). Wait for its Connections.
2. Press the Preview button in the stage's mini dock (a path with a play arrow).

**Expected:** the map goes 3D and the camera flies behind the marker, from the hike's start (not from the train there:
that's before it on the scrubber, a drag back away). The bar: **Preview**, Pause, 1×, the clock and
what's happening ("Hike, 0.0 km of 15.6"; on the train there "06:26 Train to Linthal, Bahnhof"), the day's scrubber in colours (grey rides, pale walks, purple
hike, a yellow lunch), ×. Dragged back to the start and played, the train part takes about 1 min 36 s (a lift about 24 s), followed as in a driving game: the camera low behind
and above the train, tilted far over, the train Animate map's 3D model (head and a car) running on the line
ahead of it in the lower part of the view, turning with the bends; the hike about a minute, the bar counting "Hike, 1.5 km of
15.6". At lunch the marker stops for a moment. The map's light follows the clock: dim and warm early, the
mountains' shadows moving through the day; at each change of light (every 5 minutes of the clock) the marker and the
clock wait, a moment at most, until the map has drawn it (with the network slowed in DevTools the waits grow,
up to 4 s each, and the shadows never lag behind the clock). Clicking the map opens nothing; Draw is greyed out, and there's no Panorama (the mini dock is gone).

### MD-04 Play, pause, speed, scrub
1. In a stage's preview, press Pause; drag the scrubber back to the train, then forward to the afternoon.
2. Press 1× until it says 4×, then Play.
3. While paused, drag and zoom the map; while playing, try again.
4. Pick midday in the dock's hours (under Time).

**Expected:** dragging moves the marker, camera, clock and light at once, either way. 2× and 4× play faster. The
map can be dragged only while paused. The light slider jumps the preview to that time and pauses it. At the end of
the day it stops; Play starts again from the hike's start.

### MD-05 Leaving Preview puts the map back
1. The dock's **Layers** → **Animate map** on; the stage's trains, buses and hikers move along its route. Note the map's view,
   light time and 2D/3D. Open a stage's preview, let it play.
2. Leave with ×. Again, leave with **Escape**. Again, leave with the browser's **Back**.

**Expected:** each time the bar goes, the stage's panel is still open, and the map is where it was, in 2D or 3D as
it was, with the light as it was (no warm tint if there was none), and Animate map's vehicles moving again; while
previewing they're gone (only the preview's marker or vehicle moves), Animate map still on in the dock's Layers. After leaving by × or Escape, one Back closes the
panel (not a leftover step).

### MD-06 Preview a winter trail and a hike
1. In Cross-country skiing, open a ski trail (e.g. Aeschi) and press its Preview button in the mini dock (share and Preview there, the
   panel's toolbar just its ×).
2. Open a saved hike in My Hikes (not editing) and press its Preview button next to the pencil, in the mini dock.
3. Open a ski trail that's a network of paths.

**Expected:** the trail plays with a skier and "Ski, 0.4 km of 2.0"; the hike with a hiker and "Hike, …". While
editing a hike there's no Preview button. A network trail has no Preview button.

### MD-07 Without a start station
1. Settings → clear the start station. Open a stage and Preview it.

**Expected:** the hike alone from 09:00 (no rides, no walks to stops), about a minute long.

### MD-08 A preview link
1. In a stage's preview, copy the address. Open it in a new tab.
2. Same with a shared hike (`#hike=7.9218,46.6058/7.9614,46.585&name=Wengen to Scheidegg&mode=preview`).

**Expected:** the address has `mode=preview` while previewing (and not after leaving). The new tab opens the
stage's panel, waits for the connections, then starts the preview by itself; the hike's link opens the hike (not
in Edit) and previews it.

### MD-09 Phone
**Needs:** a phone, or the browser's device mode at 360 × 740.
1. In Hiking (Winter hiking has no New hike), draw a new hike; then open a stage and Preview it.

**Expected:** drawing: the bar above the dock, the hike's details its summary card (dragged up, they stop
just above the bar). Preview: in 2D (no terrain, looking straight down, the map turning with the
route) and only the hike, from its planned start with lunch on the way (no trains, buses, walks to the stops or
waits: the clock starts when the hike does), the details step aside, the bar above the dock, the scrubber on its own
row, the map buttons bottom right (zoom in and out) still in view; leaving brings the tab back. The preview plays smoothly enough to follow (note any stutter, and whether the shadows lag).

### MD-10 Reduced motion
1. Turn on reduced motion (the system setting, or the browser's emulation). Preview a stage.

**Expected:** it opens paused, with no Play or speed; the scrubber moves the camera straight to each point (no
flight).
