# 04 Things on the map

### MP-01 Webcam
**Needs:** Weather → Webcams on.
1. Hover a violet webcam dot (a white video camera).
2. Click it.
3. Scroll the panorama sideways, then click **×** (Close webcam).
4. With Weather on too, open `#map=9/47.572/7.687&base=winter&ov=weather,webcams` and hover the St. Chrischona webcam, where the weather
   symbol covers part of it (regression); then a weather symbol with no icon under it.

**Expected:** the tooltip has the name, height and latest panorama; the panel, as wide as a place's (MP-02), has a violet dot and "Webcam: " with the name,
the 360° panorama (Loading… first), then a list: "© MeteoSwiss, images by Roundshot", when it was taken ("Taken: Today, 14:10 · a new panorama every 10 minutes", in Swiss time and at most some 20 minutes ago by day, though a time printed in the picture may be UTC: regression), and **Webcam page at MeteoSwiss ↗**; the mini dock below has only **Full screen**.
Its grip folds it to its summary card; on a phone it opens at half height, above the dock.
If the image fails: "The image could not be loaded." 4: the webcam's tooltip with its picture, not the weather's (a click
opens the webcam); the other symbol shows its weather.

### MP-02 Place
**Needs:** Places → a kind other than Viewpoints on (a viewpoint's panel: PA-05).
1. Hover a place, then click it.

**Expected:** the panel looks like a hike's: its type with a coloured dot, its name, description and height, folding
sections, and a grip that folds it to its summary card (on a phone it opens as that card, the dock staying). Its Wikipedia link, if it has one, is in the text
under the name; the mini dock below has its website (none: no mini dock); the credit at the end links to the place on OpenStreetMap; and **Photos**: "Looking for photos…", then Commons photos taken within 150 m, or "No photos taken here
on Wikimedia Commons yet", or "Photos unavailable (Wikimedia Commons not reachable)".

### MP-03 Trail closure
**Needs:** Hiking trails → Closures & detours on, and a reported closure (zoom into a canton that has some).
1. Click a closure.

**Expected:** the panel shows where, why, how long and "Reported by …", and **More information ↗** or **Document ↗**
when the closure was reported with a link or a file (many have neither: then no links); **×** closes it.

### MP-04 Lift
**Needs:** Getting there → Lifts on.
1. Hover a lift, then click one with a website and one without.

**Expected:** the tooltip names it; a click opens its website in a new tab, else its trip up on sbb.ch from
8:00 on the hiking day; unlinked lifts (mostly ski chairlifts) do nothing.

### MP-05 SAC hut
**Needs:** Accommodation → SAC huts on.
1. Hover a brown hut dot, then click it.

**Expected:** the tooltip has the name, height, beds and section; a click opens the hut's website or booking
page.

### MP-06 Car sharing
**Needs:** Getting there → Car sharing on, a hiking day picked.
1. From zoom 12, hover a red car square, then click it (further out it's a plain red dot, which does the same).

**Expected:** the tooltip says to click to book; mobility.ch opens at that station for the hiking day 8:00–18:00
(no times when there's no day or it has begun).

### MP-07 One panel at a time
1. Open a stage, then click a webcam.
2. Click a place, then a closure, then a stage.

**Expected:** each pick replaces the panel before it; the stage panel goes and `stage=` leaves the URL.

### MP-08 An icon on a route opens itself, not the route (regression)
**Needs:** the dock's Layers → Webcams on, a kind of place on; a saved hike in My Hikes that passes a webcam or place.
1. Hover a webcam that sits on a stage line, then click it, and leave the mouse still.
2. Click a place on a stage line, then a webcam or place on the saved hike's line.
3. Click the stage line beside the icon.

**Expected:** over an icon its own tooltip shows, not the route's, and the click opens the webcam or place, not the
stage or the hike; the line beside it opens the stage. One panel opens, not two; the tooltip goes with the click (regression: it stayed stuck on the map).

### MP-09 Crawled webcams
**Needs:** Weather → Webcams on; a bundle with `webcams.geojson` (`just webcams`).
1. Zoom in to 13 or closer in a region with many webcams (e.g. the Bernese Oberland), hover several; open the Legend.
2. Click an orange tile with a white camera whose tooltip shows an image.
3. Close it, then click a white tile with an orange camera and a ↗ (its tooltip says "click to open its page ↗").

**Expected:** besides MeteoSwiss's ("MeteoSwiss webcam, NNNN m"), cameras say "Webcam · <its site>"; their tooltip
shows the camera's latest image, a Roundshot's its panorama strip, or none (a link). The panel shows "Webcam: " and
the name, the image, then a list: "© <its site>", "The latest image from its site" (a Roundshot's as in MP-01) and **Webcam page ↗**;
the mini dock below it has only **Full screen**, an icon with its text below.
A camera without a picture is a white dot with a violet ring and camera and a ↗, and opens its own page in a new tab, no
panel. The legend's Symbols list both: "Webcam, embedded" (violet dot) and "Webcam, external" (white dot, violet ring, ↗).

### MP-10 Moving vehicles on the selected route
**Needs:** the dock's **Layers** → **Animate map** on (off by default); a start station (e.g. Bern) and a stage with a boat or cable
car leg and a picked connection to it (e.g. Rigi Scheidegg-Weg, `#stage=831.00`). Without a station only the hiker moves. In 3D
the vehicles are models: look at a screenshot, as the `trip-vehicles` sprite layers are filled in 2D only (below zoom 12, `trip-vehicles-dots` is filled in both 2D and 3D).
1. Select the stage and look at it zoomed out, then zoom in step by step to street level.
2. Tilt the map (or turn 3D on) and pan along the route.
3. Switch Animate map off in the dock's **Layers**.

**Expected:** below zoom 12 (in both 2D and 3D), vehicles show only as small colored circles with a white border (`trip-vehicles-dots`: red for trains, yellow for buses, black for lifts, blue for trams and boats, teal for hikers, sky blue for skiers — one dot per train or tram); at zoom 12 and closer they switch to detailed sprites (2D) or lit miniature models (3D). Trains, buses, boats and hikers come about a screen apart along their line, so a long train leg
still has one in view, however far you zoom in or out: no convoys (a cable car two cabins passing, a gondola or
chairlift at most two cabins each way). Zoomed in (zoom 16 and closer), trains, buses, boats and lifts move at their real speed, hikers and
skiers at 10 times theirs, and no faster however far you zoom in; zoomed out, faster and faster (2.5 times a
level), so they look quicker on screen the further out you are. Zooming out, they keep the same size on
screen; zoomed far in, they grow to their real size. Hikers and skiers go from the
start of the hike to its end and face the way they go, also with the map rotated. Panning and zooming stay smooth, in 2D and in
3D (lit models on the terrain). On a phone, while you drag or pinch the map, the vehicles
wait where they are and carry on when you let go; on a computer they keep moving. In 3D, lift cabins stay cleanly above the terrain at every zoom. Clicking a different route or trail clears the previous route's animation immediately. With Animate map off, everything stops and the vehicles go.

### MP-11 Webcams stay when zooming in, in 2D and 3D (regression)
**Needs:** the dock's Layers → Webcams on.
1. Open `#map=10/46.627/8.0456&base=light&ov=webcams&3d=1` (Grindelwald, in 3D).
2. Zoom in step by step to 12, 15 and 17, then switch 3D off and on again at 12.
3. In 2D, zoom out to the whole country, then in on Zermatt step by step and out again.
4. Click a webcam zoomed in, then zoom out to the whole country with its panel open.

**Expected:** a camera in view stays on the map as you zoom in, also where it touches a place name or another
symbol, unless a mountain hides it. Zoomed out, a few dozen are spread over the country, not piled up, mostly panoramas and
known places (Zurich, Zermatt, Bern…); each zoom level adds some between them, all of them from zoom 13, and zooming out
and in again gives the same ones. The white tiles (↗, no picture) show from zoom 13 only. The one open in the panel stays on the map at every zoom.

### MP-12 A webcam full screen
**Needs:** the dock's Layers → Webcams on; a bundle with `webcams.geojson` (`just webcams`).
1. Open `#map=14/47.02602/6.95817&base=light&ov=webcams` (Chaumont), click the camera in the middle, then **Full screen** in the
   mini dock below its panel.
2. Drag the panorama sideways (on a phone, swipe it).
3. Click **East**, then **South**, then press the up arrow key, then **W**, **A**, **S** and **D** (north, west, south, east), then Shift and **D**.
4. Move the mouse over the minimap, then click it in another part of the country.
5. Press Escape once, then once more.
6. Open it full screen again, go two cameras north, then click **Go there** in the middle of the four.

**Expected:** the panorama fills the window's height, with the camera's name and credit at the top left,
a minimap of Switzerland at the bottom right (on a phone top left, below the name) with the webcams as faint dots and this one
as an orange dot, which moves with each camera; over it the closest camera is highlighted, and a click shows that one; and
**North**, **East**, **South** and **West** together at the bottom, placed as on a compass, each with the name and distance of the closest camera with a
picture that way (greyed where there is none, by the border). Each click or key shows that camera: a panorama as
high as the window, another image whole. Shift and **D** slides the panorama; with a mouse, each of the four shows its letter. The first Escape closes the full screen only: the panel shows the last camera
and the map is on it; the second closes the panel. **Go there** closes it too, and the map flies up close to the camera shown,
its panel open. No button covers another, also on a phone.

### MP-13 A webcam is where it stands, not at the hotel that links to it (regression)
**Needs:** the dock's Layers → Webcams on; a bundle with `webcams.geojson` (`just webcams`).
1. Open `#map=14/46.83491/8.29011&base=light&ov=webcams` (Hotel Gasthaus Nünalp).
2. Open `#map=15/46.77424/8.27357&base=light&ov=webcams` (Melchsee-Frutt) and click the camera by the lake.

**Expected:** no webcam at the hotel. The one by the lake is "Melchsee-Frutt - See", its panel showing the panorama
of the lake.

### MP-15 Viewpoints, the best first
**Needs:** the dock's Layers → Viewpoints on.
1. Open `#map=7/46.8/8.2&base=light&ov=viewpoints`, then zoom in step by step on Schwyz (`47.03/8.69`) to 13, and out again.
2. Switch 3D on at 11 and zoom in and out.
3. Click a viewpoint at 13, then zoom out to the whole country with its panel open; close the panel.

**Expected:** zoomed out, a few dozen spread over the country, not piled up, known ones with a wide view (Grosser Mythen,
Säntis, Stockhorn, Cimetta…); each zoom level adds some, all of them from zoom 13. One in view stays as you zoom in, in 3D too
unless a mountain hides it. The one open stays at every zoom, until its panel is closed.

### MP-14 Webcams all there on a fresh load (regression)
1. Open `#map=9/46.9/8.2&base=winter&ov=webcams` in a new tab and wait for the map; count the webcams, or note where they are.
2. Switch **Webcams** off and on again in the dock's Layers.

**Expected:** webcams all over the view from the start, in its middle too (Titlis, Stans, Weggis, Mürren), none added by
step 2; no `Image "webcam" could not be loaded` in the browser's console.

### MP-16 The good hikes

**Needs:** a private window (or `walter.suggested` and `walter.onboarding` removed from the browser's storage), a forecast for tomorrow.

1. Open Walter without anything in the link; close the Welcome.
2. Click a card, look at the hike's panel, close it.
3. Close the good hikes with ×, reload the page.
4. **Good hikes** beside Filters, then **Explore**, then **Good hikes** beside Filters once more; click beside the panel, on the dock.
5. Open a link to a hike (`#stage=1.11`) in a new private window.

**Expected:** "Good hikes for" the hiking day: up to six cards (on a phone three, one below the other), each with its map; none is closed, in the fog or has a
warning in its own panel; the cards are back when the hike closes; not back after × and a reload, but from the chip **Good hikes** (on a phone its icon, and the first row of the results), not in ☰ Walter; it has only a ×, no fold; Explore only
closes it; all around the panel is dimmed, and a click there only closes it; with a link to a hike they don't come.

### MP-19 The good hikes on another day

**Needs:** a forecast for tomorrow.

1. **Good hikes** beside Filters; click **Next day** until it's greyed out, then **Previous day** until it's greyed out.
2. The same on a phone.

**Expected:** the title, the cards and the dock's calendar follow the day, from today to the forecast's last day; both buttons are in the middle below the
cards (on a phone at the left), **Explore** at the right, all on one line.

### MP-17 The good hikes on a bad day

**Needs:** a hiking day without a good hike (rain or snowfall everywhere), or filters that leave only such hikes.

1. Pick that day, **Good hikes** beside Filters.
2. The same on a phone.

**Expected:** the first card is a warning, "Not a good day for hiking" (or winter hiking, snowshoeing), with why; the others are hikes all the same,
five on a wide screen, two below the warning on a phone, each with its weather and "Take care" or "Not advised" when it has a warning.

### MP-18 The good rides and ski trails

**Needs:** a private window (or `walter.suggested` removed from the browser's storage), a forecast for tomorrow, `ways/rides.json` in the bundle (`just ways`).

1. Open `#activity=cycling`; close the Welcome if it's there.
2. Click a card, look at the route's panel, close it; close the cards with ×.
3. **Good rides** beside Filters.
4. Switch to Cross-country skiing, **Good ski trails** beside Filters; click a card, close its panel.
5. The same on a phone.

**Expected:** "Good rides for" the hiking day: cycling and mountain bike routes, or a stage of a long one ("Cycling route, stage 4"), each with its line on
its map, "~" before its time; a click opens that route or stage, the map going to it, and the cards are back when it closes. In Cross-country skiing the
cards are ski trails, with how they're groomed and "Not known if open today"; none without "Take care" has under 10 cm of snow or gusts from 70 km/h. On a day
without a good one the first card says "Not a good day for riding" or "cross-country skiing".
