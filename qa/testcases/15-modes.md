# 15 Modes

Walter is in one mode at a time: **Navigation** (the default: browsing, as always), **Edit** (drawing a hike) and
**Preview** (a route played along: the **Flyover**, in 3D over the whole window). Edit shows its tools in a mode bar below the panel; the Flyover has a bar of its own. In Navigation the same bar is an open stage's, trail's or saved hike's mini dock: its actions (a
stage's star, Done, Clone, Flyover, share and SchweizMobil ↗; a trail's share, Flyover and Panorama; a hike's pencil, Done, GPX, Flyover, share and delete), no
name and no ×. Drawing itself is in 05; these cases cover the modes.

### MD-01 Navigation's bar is a stage's mini dock
1. Open Walter, open a webcam.
2. In Hiking, open a stage (e.g. `#stage=1.05&activity=hiking`), then close it. Open it again and press **Escape**.
3. On a phone, open the stage again.

**Expected:** the webcam's bar, below its panel, has only Full screen, an icon with its text below. With the stage open, a bar just below its panel, as wide, on two rows: Favourite, Done, Clone, then
Flyover, Share, SchweizMobil ↗, each an icon with its text below (no name, no ×), all in the same colours; only Flyover's icon moves: every 5 s its ridge draws itself and the paper plane flies over it (still with reduced motion); no Swap and no Add to calendar there; the panel's toolbar has only its ×. Closing the stage (× or Escape) takes the bar away. On a phone the
bar is above the dock too, the stage's details its summary card above the bar (PH-05), nothing covered. Drawing or previewing, the mode's own bar
replaces it.

### MD-02 Edit's bar
1. In Hiking (Winter hiking has no New hike), **My Hikes** (its tab on the right edge) → **+ New hike**. Click three points.
2. Look at the dock and the bar.
3. Press **Escape**; confirm "Discard the unsaved hike?".

**Expected:** a bar just below the panel, as wide (on a phone above the dock): Undo, Redo, Reverse, Loop, Clear, Save (purple), each with its text, no name and no ×. The My Hikes panel has no
drawing buttons of its own, and no Panorama anywhere while drawing. Escape leaves Edit (asking
first, as the panel's × would); the bar goes.

### MD-03 Fly along a stage
**Needs:** a window wider than 720 px (on a phone: MD-09).
1. Open `#stage=1.11&activity=hiking`. Press **Flyover** in the stage's mini dock (a paper plane over a mountain ridge).

**Expected:** the flyover covers the whole window, as a viewpoint full screen does (the browser itself doesn't go full screen): "Via Alpina: Grindelwald →
Lauterbrunnen" top left, × top right, a bar at the bottom. "Loading the terrain…", then it starts by itself: the
camera follows a white dot along the red line from behind and above, over swisstopo's terrain and aerial photos, turning
smoothly, never through a slope. **Shadows** is on, **Buildings** and **Trees** are off.

### MD-04 Play, pause, speed, scrub, buildings
1. In a stage's flyover, press Pause, then drag the scrubber to the middle and back.
2. Press 1× until it says 4×, then Play, and let it end. Play again.
3. Turn **Buildings** on over a village, then **Trees**; then both off.

**Expected:** dragging moves the dot, the camera and the km at once, and pauses. 2× and 4× fly faster. At the end it stops;
Play starts again from the start. Buildings and trees appear and go.

### MD-11 The flyover's clock, light and shadows
**Needs:** a start station for the planned times; a hiking day in winter shows it best.
1. Open `#stage=1.11&activity=hiking`, wait for its Plan, press **Flyover**. Pause, and drag the scrubber from the start to the end.
2. Early or late in the day, turn **Light** off and on, then **Shadows**. Turn **Buildings** on over a village.
3. Clear the start station in Settings and open it again.

**Expected:** the bar has the time at its far right, bigger than the km beside it, from the plan's start of the hike to its end; playing, the camera rests a
moment for lunch, a label above the walker saying "Lunch break" with its times, gone as it goes on. The light and the mountains' shadows move with the time, without jumps, warm when the sun is low; on a
winter morning Grindelwald is in the shade of the Eiger, though that's behind the camera. Without Light: plain daylight whatever the time, the shadows still there. Without Shadows the slopes are still
shaded by the sun. Buildings are never black, and cast no shadows. 3: the clock starts at 09:00, with no lunch.

### MD-12 The flyover's weather
**Needs:** today's forecast (`just weather`); a day with fog, and one without snow, if there are any.
1. Pick a hiking day with fog and open a hike that climbs out of it (the Fog layer shows where; e.g. `#stage=951.00&activity=hiking`, up the Säntis). Press **Flyover**, let it play.
2. Turn **Fog**, **Clouds**, **Rain & snowfall** and **Snow** off and on, one at a time, in the fog, on an overcast day, in rain or snowfall (the Clouds layer shows where) and over snow.
3. Pick a day past the forecast and open the flyover again.

**Expected:** under the fog's top the view is hazy and the sky grey, with no shadows, the route still readable; higher up the camera
comes out of it without a cut, into the sun, the fog a sea with the summits out of it. On an overcast day the sky is grey, with clouds in it, and the
shadows nearly gone. Snow lies where the Snow depth layer has it, more on ridges, less on cliffs. "© MeteoSwiss" is at the bottom
right. 2: each takes away only its own: Fog the
sea and the haze, Clouds the clouds and the grey sky, Rain & snowfall the drops and the flakes (falling while it plays, still while paused), Snow the white ground. 3: the four are greyed out, "No forecast for this day".

### MD-13 A thunderstorm in the flyover
**Needs:** a forecast with a thunderstorm (the Clouds layer's legend says "Thunderstorm, flashes"), mostly in summer; without one, block this case.
1. Pick that day, open a hike that goes into the marked area, press **Flyover** and let it play.
2. In the area, turn **Clouds** off, then on.
3. Set the system to reduced motion and open it again.

**Expected:** the clouds over the area are darker and heavier, seen before the walker is there; now and then a soft glow in them, seconds apart, no
bolts. In the area a label above the walker says "Thunderstorm likely", gone on leaving it; at lunch there, both labels, one under the other. 2: the dark clouds go, the label stays.
3: no glow, the label still there.

### MD-14 The flyover as a video
**Needs:** Chrome, on a computer.
1. Open `#stage=1.11&activity=hiking`, press **Flyover**, turn **Trees** on, drag the scrubber to the middle, press **Video**. Wait until it's done.
2. Play the downloaded file, and send it in WhatsApp.
3. Press **Back to the flyover**. Press **Video** again, then **Escape** after a few seconds. Then **Video** and **Cancel**.

**Expected:** the bar shows the share done and the time left; then the file is downloaded, an MP4 named after the hike, under 16 MB or so, and **Download again** is there. The video goes
from the start to the end of the hike in a minute at most, smoothly, no terrain missing, with the trees, the name top left, the clock, the lunch break's label and "© swisstopo" ("© MeteoSwiss" too with a
forecast) at the bottom right. It plays in WhatsApp. 3: the flyover is back at the middle, filling the window, and plays; Escape and Cancel each stop the video, nothing downloaded, the flyover still open.

### MD-05 Leaving puts the map back
1. The dock's **Layers** → **Animate map** on. Note the map's view, light time and 2D/3D. Open a stage's flyover.
2. Leave with ×. Again, leave with **Escape**. Again, leave with the browser's **Back**.

**Expected:** each time the stage's panel is still open and the map is as it was: its view, 2D or 3D, light and Animate map's
vehicles moving. After leaving by × or Escape, one Back closes the panel (not a leftover step).

### MD-06 A winter trail and a hike
1. In Cross-country skiing, open a ski trail (e.g. Aeschi) and press **Flyover** in its mini dock.
2. Open a saved hike in My Hikes (not editing) and press its **Flyover**, first in the second row.
3. Open a ski trail that's a network of paths.

**Expected:** each flies along its own line, its name top left. While editing a hike there's no Flyover button, nor for a
network trail.

### MD-07 Swisstopo's 3D data can't be reached
1. In DevTools, block `3d.geo.admin.ch`. Open a stage's flyover, then press ×.

**Expected:** "The flyover can't be shown", with no bar; × goes back to the stage.

### MD-08 A flyover's link
1. In a stage's flyover, copy the address. Open it in a new tab.
2. Same with a shared hike (`#hike=7.9218,46.6058/7.9614,46.585&name=Wengen to Scheidegg&mode=preview`).
3. Open the first address on a phone.

**Expected:** the address has `mode=preview` during the flyover (and not after leaving). The new tab opens the stage's
panel, then the flyover by itself; the hike's link opens the hike (not in Edit) and its flyover. The same on a phone.

### MD-09 Phone
**Needs:** a phone (its smoothness only on a real one), or the browser's device mode at 360 × 740.
1. In Hiking (Winter hiking has no New hike), draw a new hike.
2. Open a stage, press **Flyover** and let it fly. Press **Layers**, turn **Clouds** and **Fog** on, then **Layers** again.
3. Turn the phone on its side, flying and paused, then leave with Back.

**Expected:** drawing: the bar above the dock, the hike's details its summary card (dragged up, they stop
just above the bar). The flyover covers the whole screen in 3D: its bar has the scrubber on a row of its own, then Pause, 1×, the km, the
clock and Layers, nothing cut or overlapping; Layers unfolds Light, Shadows, Fog, Clouds, Rain & snowfall and Snow (Light, Shadows and Snow on at first, or
greyed out without a forecast), with no Buildings, Trees or Video. On its side the walker's dot stays above the folded bar. It flies smoothly, and the page
doesn't reload by itself (out of memory). Back returns to the stage.

### MD-10 Reduced motion
1. Turn on reduced motion (the system setting, or the browser's emulation). Open a stage's flyover, on a phone too.

**Expected:** it opens paused, with no Play or speed; the scrubber moves the camera straight to each point (no
flight).
