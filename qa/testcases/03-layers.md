# 03 The menu and the layers

Walter's logo opens the **menu** (activity, Settings, feedback, About, Data, Developer). **Layers**, at the top right of the map, opens the base maps and the layers as tiles; **More layers** in it has the rest, and **Legend** says what the
lines, colours and signs mean. The weather, the snow and the light are in the tab **Weather** (20-conditions.md).

### DL-04 Base maps
1. In Winter hiking, open **Layers**; tap **Light**, **National map**, **Satellite**.
2. Open a link with `activity=winter-hiking&base=winter`, then **Layers**; tap **Light**.
3. Reload. Then open a link with `base=grey`.

**Expected:** the map changes with each, one at a time with a ring round it. 2: Winter, not the activity's own, is a fourth, and stays while the sheet is open. 3: the choice is kept. The sheet has three base maps, in this order: Light, National map and Satellite; the National map is in its winter colours in Winter hiking and Cross-country skiing. More layers has none. A link with `base=grey` (removed) opens the National map.
On Light and Winter labels and icons stay sharp when zooming and the trails go under the labels; on Winter nothing of Light shows through.

### DL-44 More layers
1. On Explore with all of Switzerland in view, open **Layers**, tap **More layers**.
2. Switch on **Drinking water** and **Slopes over 30°**, tap **‹**.
3. Switch Drinking water off and on again. Close, zoom in on a mountain village, tap a tap's sign.
4. Open Layers, More layers, press the phone's Back twice (in a wide window Escape).
5. Change the activity to Winter hiking, then Cycling and Cross-country skiing, and open More layers in each.

**Expected:** 1: the short sheet starts with Public transport, Webcams, Viewpoints and Lifts, in each activity, then Trails and Closures & detours in Hiking, Trails, off at first, in Winter hiking, Closures, on, in Cycling, Cross-country centres in Cross-country skiing; More layers has tiles in groups: Activity details (the activity's routes), Warnings and restrictions (not in Cycling and Cross-country skiing), On the way (Mountain restaurants, Picnic and shelters, Drinking water, Toilets), Where to stay (Hotels and guest houses, Huts, Camping), To see and do (not in Cross-country skiing), Rental and sharing (Car sharing, before it Bike rental in Cycling and Ski rental in Cross-country skiing), Map details (3D buildings, Canton borders, Forest). 2: a ring round each, and for a few seconds a note on what the last one shows, with "Zoom in" if it isn't in view yet; both are then in the short
sheet, with a note "Zoom in to see" them. 3: its tile stays while the sheet is open; the signs and the slopes are on the map, the tap opens its card. 4: the short sheet, then the map. 5: only what goes with the activity: in winter no drinking water, picnic (Shelters alone in Winter hiking) or
guardian dogs; Cross-country skiing has its centres in the short sheet, after Lifts. Slopes over 30° are only in Hiking and Winter hiking, huts not in Cross-country skiing, wildlife areas too, guardian dogs and Swiss Parks only in Hiking, car sharing in all.

### DL-09 Switching a layer off closes what it opened
1. Open a webcam, then switch **Webcams** off.
2. The same with a hotel, and with a closure and **Closures & detours**.

**Expected:** its card closes with its layer.

### DL-10 Layers remembered
1. Change the base map and switch on two layers.
2. Reload the page without a hash (open the site's plain URL).

**Expected:** the same choice comes back from the browser; a link with `base=` wins over it.

### DL-11 The menu
1. Tap Walter's logo; tap beside it. Open it again, tap **Activity**, pick another.
2. Open it, tap **Settings**, close; the same with **About**, **Data** and **Developer**.
3. Open **News on WhatsApp ↗**.

**Expected:** 1: a sheet from the bottom on a phone, under the logo in a wide window, with the activity and the start station as they are now; closed; the activity is changed, and the menu says so. 2: each opens (06), with ‹ back to the menu; closed, the page is as it was.
3: Walter's channel, in a new tab.

### DL-17 Guardian dogs and Swiss Parks
1. In Hiking, **Layers** → **More layers**: turn on **Guardian dogs**, then **Swiss Parks**; zoom to the Lower
   Engadine (Scuol).
2. Switch to Winter hiking.

**Expected:** the alps with livestock guardian dogs show in FOEN's colours from zoom 9; the parks of national
importance (the Swiss National Park among them) as a see-through wash, from zoom 7. Winter hiking has neither, in More layers nor on the map.

### DL-18 Where to stay, and the other signs
1. In Hiking, **More layers**: turn on Hotels and guest houses, Huts, Camping; then Swimming and Sights; zoom into Bern. In Cycling turn on **Bike rental** in More layers.
2. Hover one of each (with a mouse), click a hotel.

**Expected:** each kind its own dot and glyph (a bed, a house, a tent, a bike, waves, a star), from its zoom; the tip
says what it is ("Hotel, 4 stars", "B&B", "Lido", "Bike rental, PubliBike", "Castle"); a click opens the place (MP-02).

### DL-19 Route numbers on the map (regression)
1. In Hiking, zoom to 10, 11 and 12.5 anywhere with hikes (e.g. Interlaken).
2. In Winter hiking, zoom into the Jaunpass.

**Expected:** each route's number in a box of its level's colour (Hiking's greens: darkest national, lightest local),
white text (dark on local's light green and winter hiking's light pink), upright, every so often along its stages; they
hide with their hikes (filters). At zoom 10 and 11 too, several national and regional routes in view show their
number, winding ones included (not all: they give way to each other and to other symbols). Winter trails show SchweizMobil's number (e.g. 121,
770); cantonal ones none, and no empty box. Not: a map full of routes at zoom 11 with no number, or only one.

### DL-22 Forest
1. In Hiking, **More layers** → **Forest**; zoom to the Sihlwald (south of Zurich), then to zoom 8.

**Expected:** a see-through green wash over the woods, from zoom 8, under the trails and the labels.

### DL-26 Public transport stops
**Needs:** the bundle's `stops.json` (`just export-static`, or `data/export/bav_stops.py` alone).
1. In Hiking, **Layers** → **Public transport**; zoom to Interlaken at zoom 10, then
   14 (Interlaken West, Interlaken Ost, the Heimwehfluh funicular, the boat piers on the Aare).
2. Hover Interlaken Ost at zoom 14, then the bus stop beside it (Interlaken Ost, Bahnhof), in 3D and with **3D** off.
3. Go to Grindelwald at zoom 13 with Lifts on too. Hover Zytglogge in Bern at zoom 15.

**Expected:** the stops are rounded squares: at zoom 10 only the stations, lifts
and piers, from 12 the bus and tram stops too. A red square with a train for a station, a yellow one with a dark
bus for a bus stop, blue with a tram for a tram stop, dark with a cabin, a chair or a funicular car for a lift, a
dark blue one with a boat for a pier; they grow as you zoom in. From zoom 12 every stop shows in 3D too:
Interlaken Ost and West don't go missing under the base map's own labels (regression). Hovering one shows its name
and what serves it: "Interlaken Ost", "Train"; "Interlaken Ost, Bahnhof", "Bus"; "Bern, Zytglogge", "Tram · Bus". Where a hike runs over a stop, the hike's
tip shows instead. At Grindelwald the lifts' stations have the cabin or chair on the lift's line, the stations a train.

### DL-27 Toilets
**Needs:** the bundle's `places/toilets.geojson` (`just export-static`, or `data/export/osm_places.py` alone).
1. In Hiking, **More layers** → **Toilets**; zoom to Interlaken at zoom 12, then 14.
2. Hover one, then click it.
3. Look for Toilets in the other activities.

**Expected:** from zoom 12 grey-blue dots with a man and a woman, the public toilets (not those for a
restaurant's customers only). Hovering shows "Toilets" and what's known ("Toilets, free, wheelchair accessible");
a click opens it. Every activity has them.

### DL-30 Canton borders
1. **Layers** → **More layers** → **Canton borders**.
2. Zoom from the whole of Switzerland into one valley (e.g. Engelberg); switch to Satellite.
3. Switch the activity to Winter hiking, then Cycling; reload; copy the link and open it in a new tab.
4. Turn it off.

**Expected:** lilac lines along the cantons' borders, the national border too, at
every zoom and on every base map, over the snow or wind washes, under the trails and the hikes.
Every activity has it; it's kept per activity like the other layers, and the link (`ov=…,cantons`) brings it along. Off, no borders.

### DL-31 3D buildings
1. **Layers** → **More layers** → **3D buildings**.
2. Zoom into a town (e.g. Zürich HB) past zoom 14, then into a mountain village (e.g. Zermatt) with **3D** on and the
   map tilted; switch to Winter, then Satellite.
3. Switch the activity to Winter hiking; reload; copy the link and open it in a new tab.
4. Turn it off.

**Expected:** from zoom 14 the buildings rise from the ground to their height, light grey with
flat roofs; in 3D they stand on the slopes (none floating or sunk), on every base map. The trails, routes, stops
and labels stay over them. Zoomed out below 14, none. Every activity has it; it's kept per activity, and the link (`ov=…,buildings`) brings it along. Off, the flat map again.

### DL-34 Route numbers close up in 3D (regression)
**Needs:** the local dev server.
1. Open `#stage=628.00&map=18.08/46.19335/8.99051/0/75&base=aerial&3d=1&activity=hiking` (Giro del ponte tibetano,
   above Monte Carasso, zoom 18, tilted). Wait until the map has finished drawing, aerial photo and trail (up to 30 seconds without a
   graphics card), before looking or taking a picture; the same after each change in step 2.
2. Turn 3D off, then zoom out to 16 and 14.

**Expected:** a handful of 628s along the trail (3 or 4 across the view; counted in the picture, as the map's own query gives one per
trail), each in its light green box with dark
text, upright, not one every few metres, and none small, box-less or turned along the line. In 2D at zoom 18 at
least one shows; at 16 and 14 they keep their usual spacing.

### DL-45 The map's border in 3D (regression)
Regression: vertical stripes hung from the map's border, a white strip ran along it, and Shadow shaded mountains past it.
1. In 3D, in the dark theme, with Layers → **Imagery Base Map**, zoom out bit by bit to the end; tilt the map more, and move it to see its south, then its north border.
2. The same with **National map**, and with the light theme.
3. Weather tab → **Shadow** at 16:00, and look at the borders again, also in 2D and with **Light Base Map** (picked in Explore).

**Expected:** the map ends in a clean edge at every zoom, the page's colour beyond it, up to the top of the screen: no stripes under the south border, no white along the north one or at the sides, no band of sky. Zoomed in, the sky is there and comes down to the land, without a gap. Zoomed in on the mountains there are no gaps in the ground. 3: the shading and the shadows end at the same straight border, nothing shaded beyond it.

### DL-39 Mountain restaurants
**Needs:** the bundle's `places/restaurants.geojson` (`just export-static`, or `data/export/mountain_restaurants.py` alone).
1. In Hiking, **More layers** → **Mountain restaurants**; zoom to Grindelwald at zoom 9, 10, then 13.
2. Hover one, then click it. Click others until one has opening hours and a website.
3. Look for it in the other activities.

**Expected:** 1: nothing at zoom 9, from 10 dark brown dots with a fork and a knife, outside the villages. 2: the tip shows the
name, "Mountain restaurant" and the height; opened, the same, the opening hours in words ("Mon–Sun 08:00–18:00") and
**Website** where known, and it credits swisstopo and OpenStreetMap; without them, neither is there. 3: every activity has it.

### DL-41 Place names and signs (regression)
1. In Hiking on Light, 3D off, turn on **Public transport**, **Hotels and guest houses** and **Mountain restaurants**; go to Grindelwald at zoom 14.
2. The same on Winter, then on Satellite.
3. Back on Light, turn 3D on.
4. Turn the three layers off again.

**Expected:** 1 and 2: no name of a hamlet, a peak or a road runs across a sign or a route number: it stands beside them, or isn't there where there's no
room. "Grindelwald" shows whole, no sign under it, its light outline breaking the lines it crosses. Trails and routes stay under the names. 3: the same, tilted, but a stop may lie under "Grindelwald". 4: the hamlets' names that had
given way are back.

### DL-42 Signs keep their distance (regression)
1. In Hiking on Light, 3D off, turn on **Public transport**, **Webcams**, **Hotels and guest houses** and **Toilets**; go to Grindelwald at zoom 14.
2. Click a hotel, then zoom out to 12.
3. Close it and zoom in to 16.5.

**Expected:** 1: no two signs touch, nor a sign and a name; by the station its red sign shows, not the hotels around it. 2: the open hotel's sign stays,
the ones around it give way. 3: every sign shows, also where two touch.

### DL-43 The legend
1. On Explore with all of Switzerland in view, in Hiking, open **Layers**, tap **Legend**.
2. **‹**, switch on **Lifts**, then in **More layers** **Slopes over 30°** and **Drinking water**, back to Legend.
3. Close, zoom in on a mountain village, open it again.
4. Change the activity to Cycling, open it.

**Expected:** 1: the hikes' lines and the three kinds of trail, these with "zoom in to see", and the scale. 2: also the slopes' colours, the lifts' lines and the tap. 3: nothing says "zoom in to see"; each line and sign looks as on the map, the scale is the new zoom's. 4: the cycling routes, paved and unpaved, no hikes.

### DL-46 The activity's routes, hidden
1. In Hiking, **Layers** → **More layers** → Activity details: switch off **Hiking routes**.
2. Open Legend, then **Hikes**, and pick a hike.
3. Reload, then change the activity to Winter hiking, Cycling and Cross-country skiing and do the same with **Winter hiking and snowshoe trails**, **Cycling routes** and **Ski trails**.
4. In Hiking, go back to the short sheet, then switch **Hiking routes** on again in More layers.

**Expected:** 1: the routes, their numbers and the favourites' outlines go from the map; the other layers stay. 2: no hikes in the Legend; the list is as before, and the picked hike is drawn. 3: still off in Hiking after the reload, on at first in each other activity. 4: the short sheet has no tile for the routes; they're back.

### DL-47 swisstopo's snowshoe and ski tours
1. In Winter hiking, **Layers** → **More layers** → Activity details: switch on **Snowshoe tours (swisstopo)** and **Ski tours (swisstopo)**; go to Engelberg at zoom 11.
2. Open Legend.
3. Switch off **Winter hiking and snowshoe trails**.
4. Change the activity to Hiking, open More layers.

**Expected:** 1: off at first; on, teal (snowshoe) and blue (ski) lines in the mountains, under the pink trails; the short sheet has no tile for them. 2: both, in the same colours. 3: the pink trails go, the others stay. 4: neither is there, nor on the map.
