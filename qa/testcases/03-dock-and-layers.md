# 03 Dock and layers

The dock, bottom centre, holds the **activity** switch (a pill with its icon, name and ▾, then a line) at its left end; then the hiking day (calendar) and its **Time** (a clock: the hour); the layers that matter most: the **Weather** folder (a
popover with the activity's Weather layers) and the **Layers** folder (**Shadow**, **Trails** (in Hiking), **Webcams**, **Viewpoints** and **Animate map**) (the **Panorama** is in an open ski trail's mini dock, 16). About, Data and Settings are in the **☰ Walter** menu at the left of the search box, the
activities' editor at the end of the activity switch (the dock's first icon). The layers are in the **Layers** drawer on the right (its tab above the Legend's and **My Hikes**', the list of your hikes): the activity's
folders as sections, each layer a row with a switch.

### DL-01 Names on hover
1. Hover each dock icon (desktop).

**Expected:** a tip with its name, which follows the state (`Hiking day: Saturday 5 December`, `Weather`, `Layers`,
and at the left end `Activity: Hiking`, never faded and with no dot); the hiking day is tomorrow at first, or the
next usual weekday set in Settings; faded is a layer that's off (Weather or Layers with none of its layers on); one that's on has a
dot under it. No Panorama in the dock.

### DL-02 Popovers and drawers close
1. Click the calendar icon, then click on the map.
2. Click it again and press Escape.
3. Open a stage, open a dock popover, press Escape.
4. Open **Layers** and press Escape.

**Expected:** the popover closes on an outside click and on Escape; in step 3 Escape closes only the popover,
not the stage panel; the Layers drawer closes on Escape too.

### DL-03 Hiking day
1. Click the calendar icon.
2. Pick a day marked as having a forecast.

**Expected:** the calendar closes; the icon shows the day; the weather filters are enabled; the weather layer,
forecasts and plans use that day; the URL carries it.

### DL-04 Base Maps
1. Open **Layers**; under Base Maps pick each of the three maps.

**Expected:** every activity lists Imagery Base Map, Light Base Map, Winter Base Map, in this order. A link with a removed one opens the
nearest: `base=grey` and `base=color` Light Base Map, `base=color-winter` Winter Base Map.
The search finds them all ("snow": Winter Base Map). Each base map is a row like the other layers (its tile, its name, a switch on the right); the map
changes with each; only one base map's switch is on (switching one on switches the last off; the one on stays on); the
choice survives a reload. Winter Base Map is a vector map like Light Base Map: labels and icons stay sharp when zooming, the trails go
under its labels, and nothing of Light Base Map shows through it (nor of Winter Base Map under Imagery Base Map, which keeps Light Base Map's labels).

### DL-05 Hiking Switzerland Mobility levels
1. In the **Hiking** activity, open **Layers** and switch **Regional** off under Hiking Switzerland Mobility.
2. Switch to the **Winter hiking** activity; under **Snow trails** switch **Snowshoe** off, then on again.

**Expected:** regional stages leave the map and the results, and the section's count drops by one (`Hiking
Switzerland Mobility · 3`, of National, Regional, Local and Accessible); Hiking's section has no Snowshoe or Winter. In
Winter hiking, **Snowshoe** (old rose) and **Winter hiking** (light pink, dashed) are both on at first, and unticking one takes
its trails off the map and the results.

### DL-06 Hiking trails group
1. Toggle **Trails**, **Closures & detours**, **Slopes over 30°**, **Wildlife areas** one by one (zoom in to
   a mountain area).

**Expected:** each draws its layer, **Trails** our own lines, the others from geo.admin.ch; the section's heading counts those on (`Hiking trails · 3`).

### DL-07 Weather and Getting there groups
1. In **Layers**, under Weather, toggle **Weather**, **Fog**, **Snow depth**, **Webcams**; in Getting there, **Public
   transport**, **Lifts**, **Car sharing**, **Bike rental**.

**Expected:** each layer appears the first time it's switched on (loaded then, not with the page); the weather
layer shows the hiking day's forecast, or today's without one; Fog is tested in 11-fog.md, Snow depth in DL-15.

### DL-08 Places group
1. Toggle **Viewpoints**, **Drinking water**, **Picnic & fire**, **Shelters**, **Swimming**, **Sights**.

**Expected:** each kind shows its own icon on the map, loaded when first switched on.

### DL-09 Switching a layer off closes its panel
1. Open a webcam's panel (04), then switch **Webcams** off.
2. Same for a place kind and for **Closures & detours**.

**Expected:** the panel closes with its layer.

### DL-10 Layers remembered
1. Change the base map and switch on two overlays.
2. Reload the page without a hash (open the site's plain URL).

**Expected:** the same choice comes back from the browser; a link with `base=` wins over it.

### DL-11 About, Data and Settings (☰ Walter)
1. Click **☰ Walter** at the left end of the search box; click **About**, close it; the same for **Data**, then **Settings**.
2. Click the lens 🔍 at the right end of the search box, then again.
3. Switch to a winter activity with trails (13) and open ☰ Walter again.

**Expected:** the whole ☰ Walter button (icon and name) opens a small menu under it with About, Data, Send feedback (SD-14), News on WhatsApp ↗ (Walter's channel, in a new tab), Developer (three cards: the pages `#ui` and `#cartography` and the source code on GitHub, in a row, on a phone one per line; each with a small picture and opening in a new tab; the version at the end), then Settings, each with a small icon,
each closing it (Escape and a click outside too); Settings opens (06), About shows the logo (its + turning, a random colour each time, the next every 7 seconds, fading), the developers and the version, Data the
data providers with their credits. The lens only shows the results, turning into a ‹ that hides them, never the menu. The
trails' search box has the same ☰ Walter and lens. Nothing is left top right; on a phone the search box runs to the
right edge.

### DL-12 The My Hikes drawer
1. In Hiking, click the **My Hikes** tab on the right edge (under Layers and Legend); then **Legend**; then My Hikes
   again; then its **×**.
2. Open it, click **+ New hike**, press Escape; press Escape again.
3. Open **Layers**, the My Hikes section; switch **Show my hikes** off, then open My Hikes.
4. With My Hikes open, switch to Winter hiking, then to Cycling.

**Expected:** My Hikes slides in like the other drawers, one open at a time. On a desktop the drawer
stays open beside the drawing panel: the first Escape closes the drawer (still drawing), the second leaves drawing. On a phone
or tablet it steps aside while drawing: the first Escape leaves drawing and the list is back, the second closes it. The My Hikes section of Layers has
only **Show my hikes**, the same switch as the list's. Winter hiking has My Hikes without **+ New hike** (it doesn't
draw); Cycling has no My Hikes tab, and no drawer open. No My Hikes in the dock. Details in 05 (MH-30).

### DL-13 Edit activities from the activity switch
1. Open the activity switch (the dock's first icon); click **Edit activities…** under the activities.

**Expected:** the list closes and the Activities dialog opens (09); the activities are listed above it as before.

### DL-14 My Hikes in Hiking and Winter hiking (regression: custom activities)
1. In Hiking, open **Layers**: the My Hikes section with **Show my hikes**; switch it on, then off.
2. Switch to Winter hiking and look at Layers again.

**Expected:** the section's heading reads `My Hikes · 1` while Show my hikes is on, `My Hikes` when off; Winter
hiking has the My Hikes section too (Show my hikes; the My Hikes drawer without New hike). The other sections as in DL-20.

### DL-15 Snow depth
Needs: winter (Nov-May), when the stations report snow; MeteoSwiss's snow files reachable; a fresh `just snow`
(`data/processed/static/snow/`, made today).
1. In Winter hiking, open **Layers** → Weather and turn on **Snow depth** (right after Fog); look at the whole of Switzerland, then zoom
   in on the Gotthard or Davos.
2. Hover a dot with a number, then a small grey one.
3. Turn **Weather** on too.
4. Pick tomorrow in the hiking day (calendar), then the last day with a snow dot (four or five days ahead), then the day after it.
5. Copy the link and open it in a private window; turn the layer off.

**Expected:** a dot per station that measured in the last three days: coloured by the depth (pale blue for a few cm,
deeper blue, then violet past 1 m), the cm on it (dark on the pale dots, white on the dark ones), every dot with its
number; stations without snow are small grey dots without a number. Under the trails, a see-through wash of the same
colours where the model has snow: the valleys (the Rhône, the Rhine, Ticino) stay clear and follow the map, not
shifted. The tip gives the station and its height, "45 cm of snow" (or "No snow"), and when: "today 07:00, by an
observer" for the manual stations, "today 10:30, automatic" for the automatic ones. With Weather on, every snow dot
stays visible: a weather symbol that would cover one is left out (others still show). Tomorrow the wash changes (the
model's tomorrow), the dots don't (they are measured); on the last day with a snow dot the wash is still there (the model
covers 120 hours, so its run's hour decides whether that's four or five days ahead: the last of `days` in `snow/index.json`), the day after it goes and the dots stay. ☰ Walter → Data lists
MeteoSwiss for the snow depth. The link opens with Snow depth on (`ov=…snow…`); off, the dots and the wash go.
Snow depth is also in Hiking's Weather.

### DL-16 Snow depth without the model's files
Needs: `data/processed/static/snow/` renamed (or a deployed site without snow files).
1. Turn **Snow depth** on.

**Expected:** the station dots as in DL-15, no wash; nothing breaks.

### DL-17 Guardian dogs and Swiss Parks
1. In Hiking, open **Layers** → **Hiking trails** and turn on **Guardian dogs**, then **Swiss Parks**; zoom to the Lower
   Engadine (Scuol).
2. Switch to Winter hiking.

**Expected:** the alps with livestock guardian dogs show in FOEN's colours from zoom 9; the parks of national
importance (the Swiss National Park among them) as a see-through wash, from zoom 7; both credit © FOEN. Winter hiking's
Terrain has Swiss Parks, not the dogs (they're on the alps in summer only).

### DL-18 Accommodation
Needs: the bundle's `places/` built with the new kinds (`osm_places.py`, Dec 2026 or later).
1. In Hiking, open **Layers** → **Accommodation** and turn each on: SAC huts, Mountain huts, Hotels,
   Guest houses & B&Bs, Camping; then Bike rental (Getting there), Swimming and Sights (Places); zoom into Bern.
2. Hover one of each, click a hotel.

**Expected:** each kind its own dot and glyph (a bed, a house, a tent, a bike, waves, a star), from its zoom; the tip
says what it is ("Hotel, 4 stars", "B&B", "Lido", "Bike rental, PubliBike", "Castle"); a click opens the place
panel with its links and photos, as for the other places. Winter hiking's Accommodation has SAC huts, mountain huts,
hotels and guest houses.

### DL-19 Route numbers on the map (regression)
1. In Hiking, zoom to 10, 11 and 12.5 anywhere with stages (e.g. Interlaken).
2. In Winter hiking, zoom into the Jaunpass.

**Expected:** each route's number in a box of its level's colour (Hiking's greens: darkest national, lightest local),
white text (dark on local's light green and winter hiking's light pink), upright, every so often along its stages; they
hide with their stages (levels and filters). At zoom 10 and 11 too, several national and regional routes in view show their
number, winding ones included (not all: they give way to each other and to other symbols). Winter trails show SchweizMobil's number (e.g. 121,
770); cantonal ones none, and no empty box. Not: a map full of routes at zoom 11 with no number, or only one.

### DL-20 Sections by category
1. In Hiking, open **Layers** and read its sections top to bottom.
2. Do the same in Winter hiking and Cycling.

**Expected:** Hiking: Base Maps (the base maps, Shadow, Canton borders), Hiking Switzerland Mobility, Hiking trails, My Hikes, Weather
(Weather, Fog, Snow depth, Webcams), Getting there (Public transport, Lifts, Car sharing, Bike rental),
Places (Viewpoints, Drinking water, Picnic & fire, Shelters, Swimming, Sights), Accommodation (SAC huts, Mountain
huts, Hotels, Guest houses & B&Bs, Camping). The other activities the same sections in the same order, less those they
have nothing in (Winter hiking: Snow trails and Terrain for the hikes and trails; Cycling: its routes, Terrain, no My
Hikes). No section named Services, nor two with the same kind of thing; no Hiking day (it's in the dock).

### DL-21 The light of an hour
1. Open **Time** (the Swiss railway clock right of the calendar) in the dock: on top the day ("Sat 19 December", no hour yet)
   between **‹** and **›**, and a **▶ Play** button on the right; under them the
   day's hours as one bar of cells, a small gap between them, coloured like the day's light (an hour before sunrise
   to an hour after sunset), the hours' numbers under their starts (every hour, every second one on a long summer
   day); above the bar the sunrise and sunset, each a sun-on-the-horizon icon (arrow up, arrow down) and its time,
   no words, over a dashed line on the bar at their minute (08:08 and 16:40 in mid-December). No Daylight button.
2. Tap 12 (the map stays plain), then open **Layers** and, under Base Maps, turn **Shadow** on; tap the hour after the sunset's,
   then **›** until 21:00.
3. Turn 3D on and tap a few hours; then turn **Shadow** off; on again; then tap the hour picked again.
4. Zoom to the Bernese Oberland (Lauterbrunnen, zoom 11), the day in December, and tap 10, then 15.
5. Tap **▶** (Play); let it run; tap it again, then **❚❚** (Pause) halfway and tap an hour.
6. Pick a day in June and open Time again.

**Expected:** only whole hours: the light jumps from one to the next, nothing in between; the hour tapped is
raised and ringed and its time replaces the day ("12:00", alone: no day under it; a **×** beside it for no time), and the clock's hands point to it on the Time icon (the calendar's icon shows only the day; its popover only the month). **‹ ›** step an hour, past the row's ends too (the row
grows to the hour picked), up to 00:00 and 23:00 (then greyed); from "any time" they start at 12:00. At noon the
relief is shaded from the south, at 16:00 from the south-west (the shadows on the mountains' east sides), the map
warm orange around sunrise and sunset, blue at dusk and dark blue at night (no shading once the sun is down); the
trails, labels and panels stay readable and clickable. In 3D the sky turns with it. At 10:00 in December the
mountains cast their shadows north-west: Lauterbrunnen's valley floor and the north slopes in shadow, a soft-edged
dark grey wash over the relief's shading, on the lakes too (Lake Brienz grey under the south shore's mountains,
light blue where the sun reaches it); at 15:00 they fall north-east, longer. They come in a tile at a time within a
second or two, follow the sun while Play runs, and fade out as the sun sets. Picking an hour alone doesn't light the map
(regression: it turned **Shadow** on): only the weather layers follow it. Shadow off puts the plain map back and keeps
the hour on top and on the Time icon; on again, the light of that hour (12:00 when none is picked). The
hour picked, tapped again, or **×**: no time (the day again). **Play** closes the popover and starts at the first whole hour after
sunrise (from wherever the light was); it goes on with the popover closed (the clock's hands move on the Time icon;
regression: it used to stop with the popover, and the popover hid the map) and steps hour by hour to the last before sunset in about 20 s, each hour
staying until the map has drawn it (its tiles, shadows, fog and wind in: with the network slowed in DevTools, Play
slows down rather than going on over a half-drawn map), then stops
there and shows **▶ Play** again; the popover opened again while it plays shows **❚❚ Pause**, which stops it where it is, and an hour, or no time, stops it too. In June
the sunrise and sunset move (about 05:30 and 21:25), the row with them. Nothing is kept on reload.

### DL-22 Forest, tree types and vegetation height
1. In Hiking, open **Hiking trails** and turn on **Forest**; zoom to the Sihlwald (south of Zurich), then to zoom 8.
2. Turn Forest off and **Tree types** on; zoom to the Ticino (Locarno), then to the Engadine.
3. Turn Tree types off and **Vegetation height** on, over the Sihlwald, then above the tree line (Engadine, 2300 m).
4. Set a time under Time (10:00); then switch to Winter hiking.

**Expected:** Forest is a see-through green wash over the woods (swissTLM3D), from zoom 8, credited © swisstopo.
Tree types colours the forest by its mix: dark blue-green where it's conifers (the Engadine's larches and pines,
most of the Alps), bright green where it's broadleaves (Ticino's chestnuts, the Sihlwald's beeches), the shades
between for the mix, credited © FOEN / WSL. Vegetation height colours what grows by its height: pale yellow
for bushes of a metre or two, greens for trees, dark teal for the tallest (the Sihlwald's old beeches, 30 m and
more), nothing on open ground above the tree line; credited © FOEN / WSL. All three lie under the trails, the labels, and the sun's
shading and the mountains' shadows of the time picked (`sun-shade`, `sun-cast`). Winter hiking's Terrain has all three.

### DL-23 Routes under the trees
1. In Hiking, turn on **Vegetation height** and zoom to St. Moritz, zoom 13 (the stages round Lej da Staz and
   Muottas da Schlarigna).
2. Hide the local routes (the levels' filter), then turn on My Hikes with a hike through a wood; pan and zoom.
3. Zoom out to 10; turn Vegetation height off.

**Expected:** within a second of the map settling, the stages are dashed where they run under trees (5 m and
taller) and solid in the open (meadows, above the tree line, a clearing longer than ~30 m), in their own colours;
under the trees without the white casing. A stretch through a wood is dashed all along, also where two map tiles
meet (regression: a piece of the line drawn solid over the dashes). Hidden levels and filtered-out stages stay
hidden; My Hikes are dashed the same. Below zoom 11, and with Vegetation height off, the stages are drawn as
always. Hovering and clicking the stages still work.

### DL-24 The fog of the hour
**Needs:** the fog layer on, a day the fog forecast covers (today or tomorrow; `just fog` locally).
1. Open Time in the dock: its hours say nothing about the fog (no marks, no "fog forecast").
2. Tap 8, then 14, then an hour the forecast doesn't have (e.g. 22 with **›**), then tap the hour picked again (no time).

**Expected:** the fog on the map and the map legend follow the hour: "<day> 08:00" (Fog: "under fog, top ~… m"), then 14:00, its sea of
fog changing with it (where the forecast changes); an hour the forecast doesn't have shows the nearest one it has
(the legend says which); no time goes back to the day's usual hour, 10:00. The map
stays plain throughout (Shadow off).

### DL-25 Avalanches
**Needs:** internet (the bulletin is the bundle's copy, `just avalanches`, or asked from the SLF when that's old), in the season (November to May).
1. In Winter hiking, open **Layers** → Weather and turn on **Avalanches**; the whole of Switzerland in view.
2. Hover a region away from the trails (e.g. Ticino), then one on a snow trail.
3. Click a region away from the trails.
4. In Hiking, open Weather; in a custom activity made before Avalanches existed, open the Activities editor.
5. Open the **Legend** and follow the three links under Avalanche danger; again at a phone's width.

**Expected:** the warning regions are coloured by today's danger level, see-through over the map and under the
trails: pale green low, yellow moderate, orange considerable, red high (the same as SLF's bulletin map today),
with thin grey borders. Hovering a region shows its name, "Danger 3+ · Considerable" (its level and subdivision)
and a line per avalanche problem (e.g. "Wind slab · above 2'200 m · N, NE, E"), then "Click for the bulletin
(SLF)"; over a trail the trail's tip wins. Where the bulletin rates the morning and the afternoon apart (mostly wet snow in
spring), the region's label has both ("AM 2", "PM 3-"), its colour is the higher one's and its tip has a Morning and an Afternoon line;
the others have one level. The legend's **SLF bulletin ↗** and **White Risk ↗** each open that bulletin in a new tab, **Reported avalanches ↗** White Risk's map of them. A click opens SLF's bulletin page in a new tab. ☰ Walter → Data lists the SLF
with its credit, and the legend names it as the accidents' source (the map itself has no line of credits). Avalanches is in Hiking's Weather too; the older
custom activity lists it under **Not in this activity**.

### DL-26 Public transport stops
**Needs:** the bundle's `stops.json` (`just export-static`, or `data/export/bav_stops.py` alone).
1. In Hiking, open **Layers** → Getting there and turn on **Public transport**; zoom to Interlaken at zoom 10, then
   14 (Interlaken West, Interlaken Ost, the Heimwehfluh funicular, the boat piers on the Aare).
2. Hover Interlaken Ost at zoom 14, then the bus stop beside it (Interlaken Ost, Bahnhof), in 3D and with **3D** off.
3. Open the legend.
4. Go to Grindelwald at zoom 13 with Lifts on too.
5. Hover Zytglogge in Bern at zoom 15.

**Expected:** the stops are rounded squares of their own, not FOT's map tiles: at zoom 10 only the stations, lifts
and piers, from 12 the bus and tram stops too. A red square with a train for a station, a yellow one with a dark
bus for a bus stop, blue with a tram for a tram stop, dark with a cabin, a chair or a funicular car for a lift, a
dark blue one with a boat for a pier; they grow as you zoom in. From zoom 12 every stop shows in 3D too:
Interlaken Ost and West don't go missing under the base map's own labels (regression). Hovering one shows its name
and what serves it: "Interlaken Ost", "Train"; "Interlaken Ost, Bahnhof", "Bus" (FOT's data has a station and the
bus stop in front of it as two stops); "Bern, Zytglogge", "Tram · Bus". Where a hike runs over a stop, the hike's
tooltip shows instead. The legend's Symbols list Train station, Funicular, Cable car, gondola,
Chairlift, Boat, Tram stop and Bus stop. At Grindelwald the lifts' stations have the cabin or chair on the lift's
line, the stations a train.

### DL-27 Toilets
**Needs:** the bundle's `places/toilets.geojson` (`just export-static`, or `data/export/osm_places.py` alone).
1. In Hiking, open **Layers** → Places and turn on **Toilets**; zoom to Interlaken at zoom 12, then 14.
2. Hover one, then click it.
3. Open the legend. Check Cycling, Winter hiking and Cross-country skiing's Layers.

**Expected:** from zoom 12 grey-blue dots with a man and a woman, the public toilets (not those for a
restaurant's customers only). Hovering shows "Toilets" and what's known ("Toilets, free, wheelchair accessible");
a click opens its panel. The legend lists Toilets. Toilets is in each of those modes' Places section.

### DL-28 Layers, Legend and My Hikes: one drawer at a time
1. Open the site fresh (a private window).
2. Click the **Layers** tab on the right edge; then the **Legend** tab (riding on the open drawer's edge); then
   Legend again.
3. Open Layers, then a stage (from the results).

**Expected:** at first no drawer is open, only their tabs on the right edge: Layers, Legend and, in Hiking and Winter hiking, My Hikes. Layers
slides in with its sections; clicking Legend swaps it for the Legend (never both), the tab of the open one marked;
clicking the open one's tab, its ×, or Escape closes it. With a stage (or any panel) open on a computer the drawer
stays open, the stage's panel and its mini dock moving to its left, nothing covered; closed, its tabs stay on the edge beside the panel.
On a phone the drawer is most of the screen's width; it steps aside for the stage and is back once that closes. The tabs stay above the stage's
card, and above it half open (regression: they disappeared); one tapped there opens its drawer over the stage, still there once it's closed. With the
stage whole, they're hidden.

### DL-29 The Weather and Layers folders in the dock
1. In Hiking, click **Weather** in the dock; switch **Fog** on in its popover; click the map.
2. Click **Layers** in the dock (three stacked sheets, after Weather); switch **Trails** off and on, then **Shadow**, **Webcams** and **Viewpoints** on (Trails and Webcams are already on in a new browser, Viewpoints off); click the map.
3. Open the **Layers** drawer on the right.
4. Switch to Winter hiking and open Weather and Layers again; then to Cycling and Cross-country skiing.
5. Close the drawer; Layers in the dock → **More layers**; close it. Open a stage and do the same, then Escape twice.

**Expected:** Weather opens a popover above it with a switch for each layer of the activity's Weather folder (in Hiking:
Weather, Clouds, Fog, Snow depth, Avalanches), the same rows as in the Layers drawer; Fog on draws the fog and Weather
gets its dot and full colour; a click outside closes the popover. Layers opens a popover
with a switch for Shadow, one for Trails (the yellow hiking trails on the map, zoomed in), one for Webcams, one for Viewpoints and one for Animate map, each under its group's name as in the drawer (Base Maps, Hiking trails, Weather, Places, Animation), staying open while they're switched, and has its dot while Shadow, Trails, Webcams or Viewpoints is on
(Shadow with no hour picked lights the map at 12:00). The Layers drawer shows the same switches on. Each activity shows
its own Weather folder, and the same Layers folder, Trails only where the activity has the hiking trails; in an activity of your own without webcams and viewpoints it holds only Shadow and Animate map.
5: the popover closes and the Layers drawer opens; with a stage open it comes over its panel, the first Escape closes
the drawer (the panel is back), the second the panel.

### DL-30 Canton borders
1. Open **Layers**; in Base Maps, turn on **Canton borders**.
2. Zoom from the whole of Switzerland into one valley (e.g. Engelberg); switch to Imagery Base Map.
3. Switch the activity to Winter hiking, then Cycling; reload; copy the link and open it in a new tab.
4. Turn it off.

**Expected:** lilac lines along the cantons' borders (swisstopo's swissBOUNDARIES3D), the national border too, at
every zoom and on every base map, over the snow or wind washes, under the trails and the hikes.
Every activity has the switch, in Base Maps after Shadow; it's kept per activity like the other layers, and the link
(`ov=…,cantons`) brings it along. Off, no borders.

### DL-31 3D buildings
1. Open **Layers**; in Base Maps, turn on **3D buildings**.
2. Zoom into a town (e.g. Zürich HB) past zoom 14, then into a mountain village (e.g. Zermatt) with **3D** on and the
   map tilted; switch to Winter Base Map, then Imagery Base Map.
3. Switch the activity to Winter hiking; reload; copy the link and open it in a new tab.
4. Turn it off.

**Expected:** from zoom 14 the base map's buildings rise from the ground to their height (swisstopo's), light grey with
flat roofs; in 3D they stand on the slopes (none floating or sunk), on every base map. The trails, routes, stops
and the base map's labels stay over them. Zoomed out below 14, none. Every activity has the switch, in Base Maps after
Canton borders; it's kept per activity, and the link (`ov=…,buildings`) brings it along. Off, the flat map again.

### DL-32 At most 6 icons in the dock
1. In Hiking, Winter hiking, Cycling and Cross-country skiing, look at the dock.

**Expected:** the dock has at most 5 icons: the activity, the hiking day, Time, Weather and Layers, never My Hikes (a drawer on the right, DL-12).

### DL-33 The hike's day under Time
Needs: a start station (Settings, e.g. Bern), a day with connections (tomorrow).
1. Pick tomorrow as the hiking day, open a stage (Via Alpina stage 11, Grindelwald → Lauterbrunnen) and wait for its
   Plan.
2. Open **Time** in the dock.
3. Tap **Start**, then **End**; then pick a later connection there in the stage's Plan and open Time again.
4. Close the stage (×) and open Time again; then open the stage again, pick another day in the calendar and open Time.

**Expected:** under the hours a lane on the same scale: the ride there (blue), the hike (green) and the ride back
(blue), lined up with the hours above it (the bar grows to take in the day's first departure and the last hour
before home). Under it four buttons, **Leave**, **Start**, **End** and **Home**, each with its time (Leave the
connection's departure, Start the arrival plus the walk to the trail, End the start plus the hiking time and lunch,
Home the way back's arrival; "No way back" in red without one), as the panel's Plan. A button picks its nearest whole
hour (Start 09:41 → 10:00), ringed like the hour tapped, and the light and weather follow it; on a desktop the stage's
mini dock steps aside while Time is open (regression: it covered the popover's bottom). A later connection moves the
lane and the times. Without a stage, or for a day other than the plan's, no lane and no buttons; with the stage
open on another day, they come back once its connections are in.

### DL-34 Route numbers close up in 3D (regression)
Needs: the local dev server.
1. Open `#stage=628.00&map=18.08/46.19335/8.99051/0/75&base=aerial&3d=1&activity=hiking` (Giro del ponte tibetano,
   above Monte Carasso, zoom 18, tilted). Wait until the map has finished drawing, aerial photo and trail (up to 30 seconds without a
   graphics card), before looking or taking a picture; the same after each change in step 2.
2. Turn 3D off, then zoom out to 16 and 14.

**Expected:** a handful of 628s along the trail (3 or 4 across the view; counted in the picture, as the map's own query gives one per
trail), each in its light green box with dark
text, upright, not one every few metres, and none small, box-less or turned along the line. In 2D at zoom 18 at
least one shows; at 16 and 14 they keep their usual spacing.

### DL-35 Choose what moves on the map
**Needs:** Hiking with the **Wildlife areas** and **Guardian dogs** layers on, a stage selected, zoom 13 or closer; no reduced motion.
1. Open **Layers** and scroll to **Animation**, its last section; switch **Animate map** off, then on.
2. Switch **Birds** off, then **Hikers and skiers**, looking at the map each time.
3. With a start station and a connection picked, switch **Public transport** off (lifts too), then on.
4. Switch **Animate map** off and on again; reload the page.
5. Look at **Animate map** in the dock's Layers, then open Settings.

**Expected:** 1: off, the map stands still and the six kinds are greyed out; on, all move again. 2, 3: only the kind switched
off goes, the others keep moving; without cabins, the lift's own dots come back. 4: the kinds are as they were left. 5: the
same switch in the dock's Layers, always in step; Settings has none. Every activity has the section, last; one without the Wildlife areas or Guardian dogs layer has
no row for them, one without Clouds none for Rain and snow (tested in RS-03).

### DL-36 Birds are easy to find (regression)
**Needs:** **Animate map** and **Birds** on; no reduced motion.
1. Open `#map=12.5/46.62/8.04&base=light&activity=hiking` (above Grindelwald), then turn 3D on.
2. Look at other mountains: Säntis, Rheinwaldhorn, Monte Generoso. Zoom out to 10.8.

**Expected:** eagles (brown) and choughs (dark, in a flock) circle summits in each view, clear against the rock, in 2D and 3D.
Zoomed out there are fewer, on summits further apart, and a flock doesn't look like one blot.

### DL-37 Search the layers
**Needs:** Hiking.
1. Open **Layers** and type `snow depth` in the search on top, then `thunderstorm`, `slf`, `satellite`.
2. Search `thunderstorm` again and switch the layer found on, then off.
3. Search `birds` with **Animate map** off.
4. Search `xyz`; clear the field.
5. Search `fog`, close the drawer and open it again.

**Expected:** 1: only the sections and layers found stay, each with a line on what it shows under its name: Snow depth;
Clouds; Snow depth and Avalanches; the Imagery Base Map. 2: the map follows, the search stays. 3: Birds, greyed out, with Animate
map over it to switch on. 4: "No layers match in Hiking…"; cleared, every section is back. 5: the search is empty and every
layer is there.

### DL-38 Fresh snow
**Needs:** winter, a day after snowfall somewhere in Switzerland; MeteoSwiss's files reachable.
1. In Winter hiking, open **Layers** → Weather and turn on **Fresh snow** (right after Snow depth).
2. Hover a badge with a number, then a small grey one.
3. Open the **Legend**.
4. Turn **Snow depth** on too, hover a badge and the dot under it; turn Snow depth off again.
5. Pick a hiking day five days ahead; copy the link and open it in a private window.

**Expected:** 1: a rounded badge per station with the fresh snow ("+27"), coloured as the snow depth's classes; stations without
are small grey squares. 2: the station and its height, "27 cm of fresh snow in 24 hours" (or "No fresh snow in 24 hours") and
"today 07:00, by an observer" (yesterday until today's is in). 3: a **Fresh snow** section with the classes, saying it's measured, not a
forecast. 4: the badges move above the dots, both readable, each with its own tip; then back on their stations. 5: the badges
stay as they are (measured, whatever the day), the layer isn't greyed out; the link opens with it on (`ov=…freshsnow…`).

### DL-39 Mountain restaurants
**Needs:** the bundle's `places/restaurants.geojson` (`just export-static`, or `data/export/mountain_restaurants.py` alone).
1. In Hiking, open **Layers** → Places and turn on **Mountain restaurants**; zoom to Grindelwald at zoom 9, 10, then 13.
2. Hover one, then click it. Click others until one has opening hours and a website.
3. Open the legend. Search the Layers for "lunch". Check Cycling, Winter hiking and Cross-country skiing's Layers.

**Expected:** 1: nothing at zoom 9, from 10 dark brown dots with a fork and a knife, outside the villages. 2: the tip shows the
name, "Mountain restaurant" and the height; the panel has the same, the opening hours in words ("Mon–Sun 08:00–18:00") and
**Website** in its mini dock where known, and credits swisstopo and OpenStreetMap; without them, neither is there. 3: the legend
lists Mountain restaurants; "lunch" finds it; it's in each of those modes' Places section.

### DL-40 Avalanche accidents
**Needs:** the season (from November), with at least one accident in the SLF's list; the bundle's `accidents/index.json` from today (`just accidents`).
1. In Winter hiking, open **Layers** → Weather and turn on **Avalanches**; the whole of Switzerland in view.
2. Hover a diamond, then the region beside it. Click the diamond.
3. Zoom to one at zoom 10, then 12; again on a phone, and tap it there.
4. Open the **Legend**, follow **SLF accident list ↗**; turn Avalanches off.
5. Block or remove `accidents/index.json`, reload with Avalanches on.

**Expected:** 1: a small diamond with an exclamation mark at each of this season's accidents, as many as in the SLF's list; black where someone
died, white otherwise. 2: "Avalanche accident · 12 Dec 2026", the place and canton, how many were caught, fully buried and died, what they were
doing, the height and the slope, and the danger forecast that day, each only where reported; over the region, the region's tip.
The click opens the SLF's list in a new tab, and not the bulletin too. 3: the date and the place beside it, at zoom 10 where there's room, from 12
always; the tap opens the list. 4: a section **Avalanche accidents this season** with both diamonds, that places may be inaccurate, and the SLF with
the date the list was retrieved; off, diamonds and section are gone. 5: the regions as before, no accidents, no section, no error.

### DL-41 Place names and signs (regression)
1. In Hiking on Light Base Map, 3D off, turn on **Public transport stops**, **Hotels** and **Mountain restaurants**; go to Grindelwald at zoom 14.
2. The same on Winter Base Map, then on Imagery Base Map.
3. Back on Light Base Map, turn 3D on.
4. Turn the three layers off again.

**Expected:** 1 and 2: no name of a hamlet, a peak or a road runs across a sign or a route number: it stands beside them, or isn't there where there's no
room. "Grindelwald" shows whole, no sign under it, its light outline breaking the lines it crosses. Trails and routes stay under the names. 3: the same, tilted, but a stop may lie under "Grindelwald". 4: the hamlets' names that had
given way are back.

### DL-42 Signs keep their distance (regression)
1. In Hiking on Light Base Map, 3D off, turn on **Public transport stops**, **Webcams**, **Hotels** and **Toilets**; go to Grindelwald at zoom 14.
2. Click a hotel, then zoom out to 12.
3. Close its panel and zoom in to 16.5.

**Expected:** 1: no two signs touch, nor a sign and a name; by the station its red sign shows, not the hotels around it. 2: the open hotel's sign stays,
the ones around it give way. 3: every sign shows, also where two touch.
