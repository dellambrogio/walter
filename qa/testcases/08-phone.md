# 08 Phone and touch

Run on Android Chrome and iOS Safari (portrait, then landscape), or device mode at 360 × 740.

### PH-01 Layout
1. Open the site; look at Explore, Weather, Hikes and Plan.
2. Open a hike, then the whole of it. Turn the phone on its side.

**Expected:** the map runs edge to edge, the notch and the home bar clear of everything. On top Walter's logo and the lens at the left, **3D** and **Layers** at the right; at the bottom four tabs, **Explore**, **Weather**, **Hikes** and **Plan**. No + and −. The page never
scrolls sideways or widens, nothing is cut off or overlaps, on its side too.

### PH-02 No zoom on focus, Search key
1. Tap the lens, type, tap the keyboard's **Search** key.
2. Search a place with many finds (`Brienz`), tap **Search**; open **More places**.

**Expected:** iOS doesn't zoom the page in; the key reads Search and puts the keyboard away, the results staying. The places and the hikes scroll together, nothing over the tabs.

### PH-03 Pick from the list
Regression: on a real phone the first tap on a result, with the keyboard up, only put the keyboard away and landed on the map, the hike not opened. Run it on a phone.
1. Tap the lens and type; with the keyboard still up, tap a result once.
2. Press the phone's Back.
3. Tap the same hike again, then the tab **Explore**; close its card.

**Expected:** 1: one tap opens its plan, at Day (at Travel with a day selected), the keyboard gone. 2: back to the list, where it was. 3: the plan again; the map with the hike above its card (time, length, up and down, its main button); then the list.

### PH-04 Pick on the map
1. Tap a hike's line.

**Expected:** its card opens, the hike in view above it; no tip stays stuck on the map.

### PH-05 The handle
Regression: a tap on an empty spot of the map closed the hike instead of lowering it to its card.
1. Open each of the menu, **Layers**, the tab Weather's **Layers**, a hike, a viewpoint and a closure on the map; drag its handle down a little and let go, then well down.
2. Open a hike, drag its handle up, then down a little past the title, then again.
3. Open it whole (**Details**) and drag the handle to the bottom of the screen. Open it whole again and tap the map above it.
4. Open a sheet, tap its handle.
5. Open a hike from Hikes, tap **Explore** twice; open a webcam, tap **Explore**; open a webcam, the tab **Weather**, tap **Weather** again.

**Expected:** 1: none has a ×; it follows the finger, springs back, then closes. 2: the whole hike, its short card, closed. 3: closed at once; the tap lowers it to its card, the hike still open. 4: closed. 5: closed each time, still on the map.

### PH-06 The phone's Back
1. Open a hike; open the menu, **Settings**, **Lunch break**.
2. Press the phone's Back three times, without touching the screen. Press it once more.
3. Open **Layers**, close it with its handle, press Back.

**Expected:** 2: Settings, the menu, then the hike's card; then the card is closed. 3: Back does what it would have without Layers. Walter is never left before all is closed.

### PH-20 Tap targets
1. Open the site in Hiking; look at the tabs, the map's buttons, a hike's card, Layers and Weather.
2. The same in Cross-country skiing and at 414 px.

**Expected:** everything to tap is at least about 44 px high, its text whole; Layers scrolls if it's taller than the screen; nothing overlaps.

### PH-08 Share sheet
1. On a hike, a ski trail and a saved hike, tap **Share**.

**Expected:** the phone's share sheet opens; closing it does nothing else.

### PH-09 Draw a hike by touch
1. Hikes → **My Hikes** → **New hike**.
2. Tap the map twice.
3. Drag a point with a finger.
4. Tap a point, then **Remove point** in its menu.
5. Tap **Details**, then lower the card again.

**Expected:** the card has the tools in it, each with its text (none cut at 360 px), and says "Tap the map …"; the point follows the finger and the map doesn't pan under it; a tap on a
point opens its small menu (its name, **Remove point**), not removing it at once, and Remove point removes it. The whole card has the profile too.

### PH-12 Home screen
1. Add Walter to the home screen and open it from there.

**Expected:** the icon on the home screen is Walter's white W with a red + on black (not a screenshot or a letter); it opens
full screen without browser bars, with the light or dark background.

### PH-13 Markers stay under the card
1. Draw a hike with two points (PH-09) and pull its card up.
2. Pan the map so a point, the start's green ▶ or the end's flag, slides under the card.

**Expected:** the card covers the point; no marker (a point, a stop's pin, a hike's end) is drawn over it, the
tabs or the buttons.

### PH-14 A tap opens only the card
**Needs:** Webcams on (also a place, a cross-country centre and a ski trail, in their activities).
1. Tap a webcam.
2. Close it, then tap a place, a cross-country centre and a ski trail in turn.

**Expected:** each opens its card with no tip left over it on the map.

### PH-17 The welcome on a phone
**Needs:** a first visit (a private window).
1. Open the site in portrait, then turn the phone to landscape; go through both steps.

**Expected:** the welcome fits the screen; its middle scrolls, the title and its buttons stay in view
either way up, with no notification over them (in the other season "It’s winter…" comes once it's closed).

### PH-18 The screen stays on
**Needs:** a phone with the screen set to go off after 30 s.
1. Open a hike and leave the phone untouched for a minute; then close it and wait again.
2. Open a saved hike, switch to another app and back, and wait.

**Expected:** with a hike (a ski trail, a ride, a saved hike) open the screen stays on, after coming back too; closed, it goes
off as usual. Drawing a hike doesn't keep it on.

### PH-22 A sheet can always be closed (regression)
Regression: About filled the screen with its × under the status bar and no backdrop to tap, so it couldn't be closed.
**Needs:** a phone with a notch or a home bar (an iPhone, in Safari and added to the home screen), or an emulated
one (360 × 740, touch) with safe areas set (59 px top, 34 px bottom).
1. The logo → Data → Providers and credits; scroll to the end; drag its handle down.
2. The same for About and Settings, More layers and Filters.

**Expected:** each sheet sits between the status bar and the home bar, its handle visible and easy to drag even
scrolled to the end; it closes.

### PH-23 The pages fit the screen (regression)
**Needs:** a phone (or an emulated one, 390 px wide, touch).
1. Open each page of the menu, Layers with its two pages, Filters and Weather; scroll each to its end.
2. Open Plan with a hike, all four steps.

**Expected:** each fits the screen's width, nothing cut off on the right, and the page
doesn't zoom out or pan sideways.

### PH-24 3D and North up beside a card
1. Tap **3D**, turn the map with two fingers, then tap **N ↑**.
2. Open a hike; pull its card up, then down again. Close it.
3. Turn the phone on its side and open the hike again.

**Expected:** 3D tilts the map and turns to the accent colour; N ↑ is there only while the map is turned, before the other buttons, and puts it north. The card and the buttons never cover each other in any of the steps.
