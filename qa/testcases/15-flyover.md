# 15 Flyover

**Fly along it**, in the whole card of a hike, a ride's stage, a ski trail or one of My Hikes, plays its day in 3D over the whole window: **the flyover**. On a phone a handle at its top closes it, in a wide window ×.

### MD-03 Fly along a hike
**Needs:** a window wider than 720 px (on a phone: MD-09).
1. Open `#stage=1.11&activity=hiking`; **Fly along it**.

**Expected:** the flyover covers the whole window (the browser itself doesn't go full screen): "Via Alpina: Grindelwald →
Lauterbrunnen" top left, × top right, a bar at the bottom. "Loading the terrain…", then it starts by itself: the
camera follows a white dot along the red line from behind and above, over swisstopo's terrain and aerial photos, turning
smoothly, never through a slope. **Shadows** is on, **Buildings** and **Trees** are off.

### MD-04 Play, pause, speed, scrub, buildings
1. In a hike's flyover, press Pause, then drag the scrubber to the middle and back.
2. Press 1× until it says 4×, then Play, and let it end. Play again.
3. Turn **Buildings** on over a village, then **Trees**; then both off.

**Expected:** dragging moves the dot, the camera and the km at once, and pauses. 2× and 4× fly faster. At the end it stops;
Play starts again from the start. Buildings and trees appear and go.

### MD-15 The flyover follows the hike and its plan
**Needs:** a start station.
1. Open a hike, turn it round (the two arrows), **Fly along it**; close it.
2. Plan this hike for another day with a connection, **Show on the map** and fly along it.
3. Open another hike and fly along that one.

**Expected:** 1: the flight goes the way round it's shown; closed, the card is back. 2: it's on the planned day, from the planned start. 3: not with the planned hike's times.

### MD-11 The flyover's clock, light and shadows
**Needs:** a start station for the planned times; a day in winter shows it best.
1. Open `#stage=1.11&activity=hiking`, plan it for a day with a connection, **Show on the map**, then **Fly along it**. Pause, and drag the scrubber from the start to the end.
2. Early or late in the day, turn **Light** off and on, then **Shadows**. Turn **Buildings** on over a village.
3. Fly along a hike that isn't planned.

**Expected:** the bar has the time at its far right, bigger than the km beside it, from the plan's start of the hike to its end; playing, the camera rests a
moment for lunch, a label above the walker saying "Lunch break" with its times, gone as it goes on. The light and the mountains' shadows move with the time, without jumps, warm when the sun is low; on a
winter morning Grindelwald is in the shade of the Eiger, though that's behind the camera. Without Light: plain daylight whatever the time, the shadows still there. Without Shadows the slopes are still
shaded by the sun. Buildings are never black, and cast no shadows. 3: the clock starts at 09:00, with no lunch.

### MD-12 The flyover's weather
**Needs:** today's forecast (`just weather`); a day with fog, and one without snow, if there are any.
1. Plan for a day with fog a hike that climbs out of it (Weather tab → Fog shows where; e.g. `#stage=951.00&activity=hiking`, up the Säntis). **Show on the map**, **Fly along it**, let it play.
2. Turn **Fog**, **Clouds**, **Rain & snowfall** and **Snow** off and on, one at a time, in the fog, on an overcast day, in rain or snowfall (Weather tab → Clouds shows where) and over snow.
3. Plan it for a day past the forecast and fly along it again.

**Expected:** under the fog's top the view is hazy and the sky grey, with no shadows, the route still readable; higher up the camera
comes out of it without a cut, into the sun, the fog a sea with the summits out of it. On an overcast day the sky is grey, with clouds in it, and the
shadows nearly gone. Snow lies where Weather tab → Snow has it, more on ridges, less on cliffs. "© MeteoSwiss" is at the bottom
right. 2: each takes away only its own: Fog the
sea and the haze, Clouds the clouds and the grey sky, Rain & snowfall the drops and the flakes (falling while it plays, still while paused), Snow the white ground. 3: the four are greyed out, "No forecast for this day".

### MD-13 A thunderstorm in the flyover
**Needs:** a forecast with a thunderstorm (Weather tab → Clouds: its legend says "Thunderstorm"), mostly in summer; without one, block this case.
1. Plan a hike that goes into the marked area for that day, **Show on the map**, **Fly along it** and let it play.
2. In the area, turn **Clouds** off, then on.
3. Set the system to reduced motion and open it again.

**Expected:** the clouds over the area are darker and heavier, seen before the walker is there; now and then a soft glow in them, seconds apart, no
bolts. In the area a label above the walker says "Thunderstorm likely", gone on leaving it; at lunch there, both labels, one under the other. 2: the dark clouds go, the label stays.
3: no glow, the label still there.

### MD-14 The flyover as a video
**Needs:** Chrome, on a computer.
1. Open `#stage=1.11&activity=hiking`, **Fly along it**, turn **Trees** on, drag the scrubber to the middle, press **Video**. Wait until it's done.
2. Play the downloaded file, and send it in WhatsApp.
3. Press **Back to the flyover**. Press **Video** again, then **Escape** after a few seconds. Then **Video** and **Cancel**.

**Expected:** the bar shows the share done and the time left; then the file is downloaded, an MP4 named after the hike, under 16 MB or so, and **Download again** is there. The video goes
from the start to the end of the hike in a minute at most, smoothly, no terrain missing, with the trees, the name top left, the clock, the lunch break's label and "© swisstopo" ("© MeteoSwiss" too with a
forecast) at the bottom right. It plays in WhatsApp. 3: the flyover is back at the middle, filling the window, and plays; Escape and Cancel each stop the video, nothing downloaded, the flyover still open.

### MD-05 Leaving puts the map back
1. Note the map's view and 2D/3D. Open a hike's flyover.
2. Leave with × (on a phone the handle, tapped or dragged down). Again, leave with **Escape**. Again, leave with the browser's **Back**.

**Expected:** each time the hike's card is still open and the map is as it was: its view and 2D or 3D. After leaving by × or Escape, one Back closes the card (not a leftover step).

### MD-06 A ski trail, a ride and one of My Hikes
1. In Cross-country skiing, open a ski trail (e.g. Aeschi), whole, **Fly along it**; in Cycling a route's stage.
2. Open a saved hike in My Hikes, whole, **Fly along it**.
3. Open a ski trail that's a network of paths, a ride of several stages, and a hike being edited.

**Expected:** each flies along its own line, its name top left. 3: none of them has Fly along it.

### MD-07 Swisstopo's 3D data can't be reached
1. In DevTools, block `3d.geo.admin.ch`. Open a hike's flyover, then close it.

**Expected:** "The flyover can't be shown", with no bar; closed, the hike is there.

### MD-08 A flyover's link
1. In a hike's flyover, copy the address. Open it in a new tab.
2. Same with a shared hike (`#hike=7.9218,46.6058/7.9614,46.585&name=Wengen to Scheidegg&mode=preview`).
3. Open the first address on a phone.

**Expected:** the address has `mode=preview` during the flyover (and not after leaving). The new tab opens the hike's
card, then the flyover by itself; the hike's link opens the hike (not in Edit) and its flyover. The same on a phone.

### MD-09 The flyover on a phone
**Needs:** a phone (its smoothness only on a real one), or the browser's device mode at 360 × 740.
1. Open a hike, **Details**, **Fly along it** and let it fly. Press **Layers**, turn **Clouds** and **Fog** on, then **Layers** again.
2. Turn the phone on its side, flying and paused, then leave with Back.
3. Open it again and drag the handle at the top down.

**Expected:** the flyover covers the whole screen in 3D: its bar has the scrubber on a row of its own, then Pause, 1×, the km, the
clock and Layers, nothing cut or overlapping; Layers unfolds Light, Shadows, Fog, Clouds, Rain & snowfall and Snow (Light, Shadows and Snow on at first, or
greyed out without a forecast), with no Buildings, Trees or Video. On its side the walker's dot stays above the folded bar. It flies smoothly, and the page
doesn't reload by itself (out of memory). Back and the handle return to the hike.

### MD-10 Reduced motion
1. Turn on reduced motion (the system setting, or the browser's emulation). Open a hike's flyover, on a phone too.

**Expected:** it opens paused, with no Play or speed; the scrubber moves the camera straight to each point (no
flight).
