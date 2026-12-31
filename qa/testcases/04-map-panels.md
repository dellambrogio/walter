# 04 Things on the map

What's tapped on the map opens a card: at the bottom of a phone (its handle closes it), in the column on the left in a wide window (× closes it). Webcams, Viewpoints, Public transport and Closures & detours are in **Layers**, the rest in **More layers**.

### MP-01 Webcam
**Needs:** Layers → Webcams on.
1. Zoom in near Pilatus; with a mouse, hover a webcam's sign; click it.
2. Drag (on a phone swipe) the picture sideways. Follow the link under it.
3. Close it: × in a wide window, the handle tapped or dragged down on a phone; open one again and press Escape.
4. Block the picture's address in the browser's tools and open one.

**Expected:** 1: the tip has the name and the latest picture; the card "Webcam", its height if known, when the picture was taken ("Today, 14:10", in Swiss time and at most some 20 minutes ago by day, though a time printed in the picture may be UTC: regression), the name, the picture from edge to edge, a full screen button and the
camera's site with its credit. 2: a 360° one goes round, the card stays; the site opens in a new tab. 3: closed at once. 4: it says that the picture couldn't be loaded, nothing breaks.

### MP-02 Place
**Needs:** Layers → More layers → Hotels (or another kind, not Viewpoints) on.
1. Hover a place, then click it; try one with a website and one without.
2. Close it.

**Expected:** a card like a webcam's: its kind and height with a coloured dot, its name, its photos from edge to edge ("Looking for photos…", then those on Wikimedia Commons taken within 150 m, swiped sideways, each with its author and licence; nothing there when there
are none or Commons can't be reached), its opening hours, **Website** and **Wikipedia** when it has them; the credit links to the place on OpenStreetMap. The place stays in view above the card. 2: closed with its handle, × or Escape.

### MP-03 Trail closure
**Needs:** Layers → Closures & detours on, and a reported closure (zoom into a canton that has some).
1. Click a closure.

**Expected:** "Trail closed" or "Detour", with where, why, how long and "Reported by …", and **More information ↗** or **Document ↗**
when it was reported with a link or a file (many have neither: then no links). It closes as any card.

### MP-04 Lift
**Needs:** More layers → Lifts on.
1. Hover a lift, then click one with a website and one without.

**Expected:** the tip has its kind, name, from which height to which and its length; a click opens its website in a new tab, else its trip up on sbb.ch ("click for its timetable"); unlinked lifts (mostly ski chairlifts) do nothing.

### MP-05 SAC hut
**Needs:** More layers → SAC huts on.
1. Hover a brown hut dot, then click it.

**Expected:** the tip has the name, height, beds and section; a click opens the hut's website or booking
page.

### MP-06 Car sharing
**Needs:** More layers → Car sharing on.
1. From zoom 12, hover a red car square, then click it (further out it's a plain red dot, which does the same).

**Expected:** the tip has the station and says to click to book; mobility.ch opens at that station for the day of the plan 8:00–18:00 (no times when that has begun).

### MP-07 One card at a time
1. Open a hike, then click a webcam.
2. Click a place, then a closure, then a hike.

**Expected:** each takes the place of the one before it; the hike goes and `stage=` leaves the URL.

### MP-08 A sign on a route opens itself, not the route (regression)
**Needs:** Webcams and a kind of place on; a saved hike in My Hikes that passes a webcam or place.
1. Hover a webcam that sits on a hike's line, then click it, and leave the mouse still.
2. Click a place on a hike's line, then a webcam or place on the saved hike's line.
3. Click the line beside the sign.

**Expected:** over a sign its own tip shows, not the route's, and the click opens the webcam or place, not the
hike; the line beside it opens the hike. One card opens, not two; the tip goes with the click (regression: it stayed stuck on the map).

### MP-09 Webcams with and without a picture
**Needs:** Webcams on; a bundle with `webcams.geojson` (`just webcams`).
1. Zoom in to 13 or closer in a region with many webcams (e.g. the Bernese Oberland), hover several; look at Layers → **Legend**.
2. Click one whose tip shows a picture.
3. Close it, then click a white dot with a violet ring and a ↗.

**Expected:** besides MeteoSwiss's, cameras of many sites; those with a picture open it in a card, with their site's credit. A camera without a picture opens its own page in a new tab, no
card. The legend has both: "Its picture opens here" and "Opens its own website".

### MP-11 Webcams stay when zooming in, in 2D and 3D (regression)
1. Open `#activity=hiking&map=10/46.627/8.0456&base=light&ov=webcams&3d=1` (Grindelwald, in 3D).
2. Zoom in step by step to 12, 15 and 17, then switch 3D off and on again at 12.
3. In 2D, zoom out to the whole country, then in on Zermatt step by step and out again.
4. Click a webcam zoomed in, then zoom out to the whole country with its card open.

**Expected:** a camera in view stays on the map as you zoom in, also where it touches a place name or another
symbol, unless a mountain hides it. Zoomed out, a few dozen are spread over the country, not piled up, mostly panoramas and
known places (Zurich, Zermatt, Bern…); each zoom level adds some between them, all of them from zoom 13, and zooming out
and in again gives the same ones. Those without a picture show from zoom 13 only. The one open stays on the map at every zoom.

### MP-12 A webcam full screen
**Needs:** a bundle with `webcams.geojson` (`just webcams`).
1. Open `#activity=hiking&map=14/47.02602/6.95817&base=light&ov=webcams` (Chaumont), click the camera in the middle, then its full screen button (on a phone a tap on the picture does it too).
2. Drag the panorama sideways. On a phone tap it, then again.
3. Click **East**, then **South**; then press the up arrow key, **W**, **A**, **S** and **D** (north, west, south, east), then Shift and **D**.
4. Click the small map of Switzerland in another part of the country.
5. Press Escape (on a phone Back) once, then once more.
6. Open it full screen again, go two cameras north, then **Go there** (on a phone the pin at the top right).

**Expected:** the picture fills the window, with the name and credit, a small map of Switzerland with the webcams and this one as a dot that moves with each camera, and
**North**, **East**, **South** and **West** at the bottom, each with the name and distance of the closest camera with a
picture that way (greyed where there is none, by the border), always in the same place. 2: it turns; on a phone the names and buttons go, then they're back. 3: each shows that camera; Shift and **D** turns the panorama. 4: a camera there. 5: first the full screen only: the card has the last camera
and the map is on it; then the card. 6: the map goes up close to the camera shown, its card open. No button covers another.

### MP-13 A webcam is where it stands, not at the hotel that links to it (regression)
**Needs:** a bundle with `webcams.geojson` (`just webcams`).
1. Open `#activity=hiking&map=14/46.83491/8.29011&base=light&ov=webcams` (Hotel Gasthaus Nünalp).
2. Open `#activity=hiking&map=15/46.77424/8.27357&base=light&ov=webcams` (Melchsee-Frutt) and click the camera by the lake.

**Expected:** no webcam at the hotel. The one by the lake is "Melchsee-Frutt - See", its card showing the panorama
of the lake.

### MP-14 Webcams all there on a fresh load (regression)
1. Open `#activity=hiking&map=9/46.9/8.2&base=winter&ov=webcams` in a new tab and wait for the map; count the webcams, or note where they are.
2. Switch **Webcams** off and on again in Layers.

**Expected:** webcams all over the view from the start, in its middle too (Titlis, Stans, Weggis, Mürren), none added by
step 2; no `Image "webcam" could not be loaded` in the browser's console.

### MP-15 Viewpoints, the best first
1. Open `#activity=hiking&map=7/46.8/8.2&base=light&ov=viewpoints`, then zoom in step by step on Schwyz (`47.03/8.69`) to 13, and out again.
2. Switch 3D on at 11 and zoom in and out.
3. Click a viewpoint at 13, then zoom out to the whole country with its card open; close it.

**Expected:** zoomed out, a few dozen spread over the country, not piled up, known ones with a wide view (Grosser Mythen,
Säntis, Stockhorn, Cimetta…); each zoom level adds some, all of them from zoom 13. One in view stays as you zoom in, in 3D too
unless a mountain hides it. The one open stays at every zoom, until its card is closed.
