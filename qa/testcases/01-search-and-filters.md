# 01 Search and filters

The filter chips show only with the results open (click the lens 🔍 at the end of the search box, or into the box, first); closed, with
filters set, a **Filters · N** pill stands for them (SF-18).

### SF-01 Results open from the search
**Needs:** the page freshly loaded.
1. Click the lens 🔍 at the right end of the search box.
2. Click it again (now a ‹).
3. Click into the search box.

**Expected:** the results list opens under the search, shows a count like `976 of 976 hikes` and closes again; focusing
the search box opens it too.

### SF-02 Search by word start, without accents
1. Type `zurich` in **Search hikes and places**.
2. Replace it with `burg`.
3. Replace it with a route number, e.g. `5`.

**Expected:** `zurich` finds stages with Zürich in the route, start or end name; `burg` finds Burgdorf and
Bürgenstock (every word typed starts a word of a name; ü matches u), not Laufenburg or Schwarzenburg; the route
number lists that route's stages. The map shows only the
matching stages.

### SF-03 Range chips: Length, Time, Ascent
1. Click the **Length** chip, drag the minimum to 10 km and the maximum to 15 km.
2. Close the popover by clicking the chip again.
3. Do the same for **Time** (e.g. ≤ 4 h) and **Ascent** (e.g. ≥ 500 m).

**Expected:** the chip shows the value (`10 km–15 km`, `Time ≤ 4 h`, `↑ ≥ 500 m`) and looks pressed; the list
and the map keep only matching stages; the count drops.

### SF-04 Clear one chip and all chips
1. Set two range chips as in SF-03.
2. In one chip's popover click **×** (Clear) next to its value.
3. Click **Clear** at the end of the chip row.

**Expected:** step 2 resets only that chip to its label and "any"; step 3 resets all chips and the weather
chips, and **Clear** disappears.

### SF-05 Fitness and Technique grades
1. Open **Fitness**: no grade is pressed (any). Click one grade, then a second.
2. Unpress both, one after the other.

**Expected:** the first click presses only that grade and the chip reads `Fitness: <grade>`; the second adds it
(`Fitness: <grade>, <grade>`) and the list narrows to those grades. Unpressing the last one goes back to any: the
chip reads `Fitness` again and every stage is listed (nothing picked means any, never none).

### SF-06 Station chip
**Needs:** a start station to set.
1. Look at the chip row before and after setting the start station.
2. Set **Distance from <station>** to ≤ 30 km.

**Expected:** the chip appears as soon as a start station is set, named after it (**Distance from Zürich HB**; its
popover `Distance from Zürich HB`), and reads `≤ 30 km from Zürich HB` once set; the sort offers
**Distance from Zürich HB**. The list shows `NN km away`.

### SF-07 Weather chips need the Weather layer and a hiking day
1. With the Weather layer off, look for **Dry** and **Sunny**; turn the layer on, with no hiking day, hover **Dry**.
2. Pick a hiking day in the dock's calendar, then press a weather chip (e.g. dry).
3. Turn the Weather layer off, then on again.
4. With **Dry** on, on a day with some rain about, open a few of the results, then **Hour by hour**; the same with **Sunny**.

**Expected:** with the layer off there are no weather chips; with it on but no day they're greyed out ("Set a
hiking day in the calendar first"); with a day they filter the stages by that day's forecast and each result shows
a forecast line. Turning the layer off hides them and stops filtering (the results come back, no **Clear** for
them); on again, the chip is still pressed and filters again. 4: a dry hike has under 1 mm of rain and a chance under 50% in the table's **Day** row
(8:00 to 18:00; rain before or after may show in the hours) and no rain or snow symbol on its day; a sunny one has sunshine for half the daylight
or more (~4 h in December, 5 h in June).

### SF-08 Sort
1. Tap the sort, at the right end of the line over the list (**Length ▾**), and go through Length, Time, Ascent, Name.
2. Set a start station and look at the options again.

**Expected:** the button names the order in use, a pick closes the menu, and the list reorders each time (Name: by route name, then stage number). **Distance from station**
shows only with a start station.

### SF-09 Map area only
1. Zoom the map into one valley with the results open.
2. Tap the **Map area only** chip (the first of the filter chips) to turn it on.
3. Pan to an area with no stages (e.g. a lake); then tap the chip again.
4. Turn it on and reload the page.

**Expected:** the chip is off whenever the page opens, also after the reload (regression: it was on by default); pressed, the count reads `listed/matching` (tooltip "N in the map area, of M matching the
filters") and follows the map; off, it reads `M of 976 hikes` (976 of 976 with the default levels, Accessible among them; 887 with it off): the
total is the stages the activity can list, in Hiking without the snowshoe and winter trails (regression: it once read
`… of 2'083`); in Winter hiking `… of 1'107`. In an empty area the list says "None in this part of the map. Zoom
out or move the map." The chip doesn't count in the filters pill, and **Clear** leaves it as it is; the same
chip is in the ski trails' and sledge runs' list.

### SF-10 Hover and click a result
1. Hover a result.
2. Click it.

**Expected:** hovering highlights the stage on the map; clicking opens its panel and the map flies to it; the
result is marked selected.

### SF-11 My Hikes in the results
**Needs:** two saved My Hikes with different names (see 05).
1. Open the results with an empty search.
2. Type the first word of one hike's name.
3. Set **Length** to exclude that hike.
4. Move the map away from it with **Map area only** pressed.

**Expected:** My Hikes come first, with the My Hikes colour and `My Hikes · 8.4 km · 3 h · ↑600 m`; the search,
Length, Time, Ascent and the map area filter them like stages; Fitness, Technique, station and weather don't.
A click opens the hike's panel.

### SF-12 Stages fail to load
1. In devtools, block the stage list request (`stages` in the data bundle) and reload.

**Expected:** the count reads "Could not load hikes"; the rest of the page still works.

### SF-13 Above fog
**Needs:** a bundle with the fog forecast (`just fog`), on a day with a sea of fog.
1. With the Fog layer off, look for **Above fog**.
2. Turn on the Fog layer (Weather → Fog), pick a hiking day the forecast covers, press **Above fog**.
3. Pick a day past the forecast; then turn the Fog layer off.

**Expected:** with the layer off there's no **Above fog** chip. Pressed, it keeps the
hikes whose highest point is above the fog top where they are, or that have no fog there, and in overcast
only those whose highest point is above the clouds' top there (e.g. 6 Dec 2026: 730 of 887); the map and the list agree, and `fog=1` is in the link. A day without a forecast
greys it out ("No fog forecast for the hiking day") and all hikes are back; turning the layer off hides it and
all hikes are back.

### SF-14 Snow depth
**Needs:** a bundle with the snow model (`just snow`).
1. With the Snow layer off, look for **Snow**.
2. Turn on the Snow layer, pick a hiking day the model covers, open **Snow** and drag the range to 30 cm and more.
3. Set it to 0–0 (no snow); then pick a day past the model, then turn the layer off.

**Expected:** with the layer off there's no **Snow** chip; on without a hiking day it works with today's
snow, as the layer on the map does ("Snow depth today" over the range; with a day, "Snow depth on the hiking day"). The range keeps the hikes whose snow depth (the most at their two trail ends and the
middle of their area) is in it, e.g. 6 Dec 2026: ≥ 30 cm 413 of 887, none 352; the chip reads "Snow ≥ 30 cm", the
map and the list agree, `snow=30-150` is in the link. A day past the model greys it out ("No snow model for the hiking day"), the layer off hides it; either
way all hikes are back.

### SF-15 A layer's chips follow the layer
1. Open a link with `fog=1` in it and the Fog layer off (e.g. `#fog=1&base=light&ov=trails`).
2. Turn on Fog in Weather.

**Expected:** at first no **Above fog** chip, no **Clear**, the fog filter doesn't filter; with the layer on the
chip shows, pressed, and filters (with a hiking day the forecast covers).

### SF-16 Places: towns, regions and peaks
**Needs:** the network (swisstopo's search, api3.geo.admin.ch).
1. Type `säntis` in **Search hikes and places**.
2. Click **Säntis** (Peak · AI · Schwende-Rüte) under **Places**.
3. Replace the search with `engadin` and click the landscape (Alta Engadina or Oberengadin).
4. Clear the search.
5. Switch to Cross-country skiing and search `davos`.
6. On a phone (or a narrow window), search `zermatt` and pick the municipality.

**Expected:** a **Places** group lists above the hikes: three, then **More places** for the others, up to 6 (each with a
red pin, its kind and its canton and municipality; no buildings, roads or rail tracks); the hikes matching the text
still list under it. Picking the peak flies the map there, close up and clear of the list, with a red pin on the summit;
picking the landscape fits all of it to the right of the list, without a pin. The place's name stays in the box; ×, or
typing again, takes the place and its pin away. The trails' search lists places too. On a phone the list closes after the pick so
the place shows.

### SF-17 Picking a place shows all the routes there (regression)
**Needs:** the network (swisstopo's search, api3.geo.admin.ch).
1. Type `bell` in **Search hikes and places**.
2. Click **Bellinzona** (Municipality · TI) under **Places**.
3. Switch to Cross-country skiing, type `davos` in **Search ski trails** and click **Davos** (Municipality · GR).

**Expected:** the box says Bellinzona, then Davos, and the map around Bellinzona shows every stage there (the
ViaGottardo, the regional and local routes), not only the ones whose name has a word starting with "bell"
(regression: the typed letters stayed and kept filtering the map, so most routes seemed gone); around Davos every
ski trail shows.

### SF-18 The chips only while searching and filtering
1. Open the page with no filters in the link and close the results if they're open.
2. Click into **Search hikes and places**, open **Length** and set 5–15 km, tap **Favourites**.
3. Close the results with **‹** (on a phone, swipe the sheet down).
4. Click **Filters · 2**, then close the results again and click **×** on the pill.
5. Switch to Cross-country skiing and do steps 2–4 with **Lit** and a length.

**Expected:** with the results closed and no filters set, no chips show next to (or under) the search box; with
the results open the chips show. Closed with filters set, only a **Filters · 2** pill shows (the map stays
filtered); clicking it opens the results and the chips, × clears every filter and the pill goes. The ski
trails' chips do the same.

### SF-19 Group the results by canton
**Needs:** a bundle with the cantons (`just export-static`, or `.venv/bin/python data/export/cantons.py` on the one
there).
1. Open the results (**Map area only** off, as the page opens).
2. Open the sort's menu (**Length ▾**) and turn **Group by canton** on; scroll down the list.
3. Sort by **Time**; zoom the map into the Bernese Oberland and turn **Map area only** on.
4. Turn **Group by canton** off.

**Expected:** the hikes come under a heading per canton (`AARGAU 13`, `APPENZELL AUSSERRHODEN 17`…), the cantons
in alphabetical order, **Outside Switzerland** last (e.g. the Liechtenstein and Italian stages); a stage is under
the canton it starts in (Vaduz → Sargans: St. Gallen, its start being abroad). While scrolling, the canton's
heading stays at the top of the list. Each group keeps the sort, and only the cantons with hikes in the map area
show. Off: the plain list again. My Hikes stay first, outside the groups. A bundle without cantons has no such switch.

### SF-20 The search stays until it's cleared
**Needs:** the network (swisstopo's search, api3.geo.admin.ch); a fresh browser (no recent searches).
1. Type `grindelwald` in **Search hikes and places** and click **Eiger Trail**.
2. On a phone, close the hike.
3. Under **Places**, click **Grindelwald** (Municipality · BE).
4. Click the first hike, then the box's **×** (on a phone, close the hike first).
5. Type `burg`, press Enter, then click ×.
6. In **Recent**, click the × of `burg`, then **Grindelwald**.
7. Draw a new hike with a point or two (My Hikes → New hike), search `zermatt` and pick the municipality.

**Expected:** after the Eiger Trail the box still says grindelwald and the list its hikes (on a phone the list closes,
and is back once the hike is closed). Grindelwald is listed once for BE. Picking it closes the hike; the box says
Grindelwald, the list **Hikes near Grindelwald**, sorted by **Nearest**: the Via Alpina's stages first, each with its
distance from Grindelwald. × empties the box and the list is all the hikes again, by length, under **Recent**: the
hike, Grindelwald and the Eiger Trail, the newest first. `burg` comes on top, and goes with its ×; Grindelwald there does as
picking it did. In a reloaded page they're still there. The hike being drawn stays open, with its points, when the map
goes to Zermatt.

### SF-21 The results with the arrow keys
**Needs:** a computer's keyboard; the network (swisstopo's search).
1. Type `grindelwald` in **Search hikes and places**; press ↓ three times, then ↑ three times.
2. Press ↓ until **More places**, then Enter; go on with ↓ to the first hike and press Enter.
3. Press ↑ up to **Grindelwald** (Municipality) and Enter; then ↓.
4. On a result, type a letter.

**Expected:** ↓ marks the places one by one and ↑ goes back up, from the first into the box. Enter on More places
shows the others and marks the first of them. A hike marked shows on the map, the list scrolls to keep it in view, and
Enter opens it. Enter on Grindelwald goes there, and ↓ marks the first hike near it. A letter typed goes in the box.

### SF-22 The results' three heights
**Needs:** a computer (a window wider than 720 px).
1. Open the results and scroll the list; click the grip at the bottom, three times.
2. Click the **up arrow** (Show less) twice, then the **down arrow** (Show more) twice.
3. Open a hike from the list, then the **up arrow** twice; scroll over the single result; open another hike on the map.
4. Click in the search box; then type `eiger`.
5. Make it half, click the results' **×**, then the lens; the same with a single result, then click in the search box.

**Expected:** the panel goes from whole to half as tall, to a single result, and whole again; the grips, the arrows and × stay in place as the
list scrolls. At half both arrows show. The single result is the first one that was in view, or the open hike if it's listed, whole
and alone, under **Hikes** and the count; scrolling goes to the next one. A click in the search box leaves it so; typing makes it whole. ×
closes the results; the lens and the search box bring them back at the height they had.

### SF-23 The arrow keys after changing the results' height (regression)
**Needs:** a computer's keyboard.
1. Open the results and scroll the list; click the grip at the bottom, then press ↓ twice and ↑ once.
2. Click the **up arrow** down to a single result, then press ↓ twice; click the **down arrow** twice, then press ↓.

**Expected:** the arrows go on from the list as it is, no longer nothing: the first ↓ marks the first hike in view (the next one, if the open
hike is in view), then they move one by one. On a single result each ↓ shows the next one.
