# 01 Search and filters

The filters are in the **Filters** drawer on the right: click the filter chip (**Filters ▾**, or the preset on) beside the search box, then **All
filters…**. The chip and its presets: SF-18, SF-24 to SF-26.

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

### SF-03 Ranges: Length, Time, Ascent
1. In the Filters drawer, drag **Length**'s minimum to 10 km and its maximum to 15 km.
2. Do the same for **Time** (e.g. ≤ 4 h) and **Ascent** (e.g. ≥ 500 m).

**Expected:** each range shows its value (`10 km–15 km`, `≤ 4 h`, `500 m+`) with an × and turns red; the list
and the map keep only matching stages; the count at the drawer's foot drops, the same as the list's; the chip says `Filters · 3`.

### SF-04 Clear one filter and all of them
1. Set two ranges as in SF-03.
2. Click the **×** (Clear) next to the value of one.
3. Click **Clear** at the drawer's foot.

**Expected:** step 2 resets only that one to "any"; step 3 resets all of them, the weather's
too, and **Clear** is greyed out.

### SF-05 Fitness and Technique grades
1. In the Filters drawer look at **Fitness**: no grade is pressed (any). Click one grade, then a second.
2. Unpress both, one after the other.

**Expected:** the first click presses only that grade; the second adds it
and the list narrows to those grades. Unpressing the last one goes back to any: it says `any` again and every stage is listed (nothing picked means any, never none).

### SF-06 Distance from the station
**Needs:** a start station to set.
1. Look at the Filters drawer before and after setting the start station.
2. Set **Distance from <station>** to ≤ 30 km.

**Expected:** the range appears as soon as a start station is set, named after it (**Distance from Zürich HB**); the sort offers
**Distance from Zürich HB**. The list shows `about 1 h 30 away`.

### SF-07 The weather filters need the Weather layer and a hiking day
1. With the Weather layer off, look for **Dry** and **Sunny**; turn the layer on, look at **Dry**.
2. Pick a hiking day past the forecast in the dock's calendar, look at **Dry**; pick one it covers, then turn one on (e.g. Dry).
3. Turn the Weather layer off, then on again.
4. With **Dry** on, on a day with some rain about, open a few of the results, then **Hour by hour**; the same with **Sunny**.

**Expected:** with the layer off there are no weather filters in the drawer; with it on they're there, for tomorrow at first;
on a day past the forecast they're greyed out, saying why; with a day it covers they filter the stages by that day's forecast and each result shows
a forecast line. Turning the layer off hides them and stops filtering (the results come back, the chip doesn't count
them); on again, the filter is still on and filters again. 4: a dry hike has under 1 mm of rain and a chance under 50% in the table's **Day** row
(8:00 to 18:00; rain before or after may show in the hours) and no rain or snow symbol on its day; a sunny one has sunshine for half the daylight
or more (~4 h in December, 5 h in June).

### SF-08 Sort
1. Tap the sort, at the right end of the line over the list (**Best ▾**, the default), and go through Length, Time, Ascent, Name.
2. Set a start station and look at the options again.
3. With the Weather, Fog and Snow layers off, sort by **Best for this day**; then pick another hiking day.
4. Sort by **Panorama**, in Winter hiking too; pick another hiking day.

**Expected:** the button names the order in use, a pick closes the menu, and the list reorders each time (Name: by route name, then stage number). **Distance from station**
shows only with a start station. 3: the button says **Best**; each hike says why in one line with its weather ("☀️ Sunny, −2…6 °C · no snow"), those with something to take care of come after
those without (10 cm of snow, a detour, avalanche danger 3, an end near sunset), those not advised last (30 cm, a closed trail, danger 4, an end after sunset; snow doesn't count in Winter hiking), the connecting paths at the very end.
"Great views" shows only on a sunny or partly sunny day, out of the fog (Stoos - Panoramaweg Fronalpstock in Winter hiking).
A hike it says has snow, is closed or in avalanche danger has the same in the warning of its panel. The order and the reasons change with the day; on
one past the forecasts there are no reasons for the weather, the fog, the snow or the avalanche danger, and among those with nothing against them the nearest come first.
4: the highest **Panorama … of 100** first (Winter hiking: Stoos - Panoramaweg Fronalpstock), the connecting paths last; the order stays the same on another day.

### SF-09 Map area only
1. Zoom the map into one valley with the results open.
2. In the Filters drawer turn **Map area only** (the first of the filters) on.
3. Pan to an area with no stages (e.g. a lake); then turn it off.
4. Turn it on and reload the page.

**Expected:** it's off whenever the page opens, also after the reload (regression: it was on by default); on, the count reads `listed/matching` (tooltip "N in the map area, of M matching the
filters") and follows the map; off, it reads `M of 976 hikes` (976 of 976 with the default levels, Accessible among them; 887 with it off): the
total is the stages the activity can list, in Hiking without the snowshoe and winter trails (regression: it once read
`… of 2'083`); in Winter hiking `… of 1'107`. In an empty area the list says "None in this part of the map. Zoom
out or move the map." It doesn't count in the filter chip, and **Clear** and the presets leave it as it is; the ski trails' and sledge runs'
filters have it too.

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
4. Move the map away from it with **Map area only** on.

**Expected:** My Hikes come first, with the My Hikes colour and `My Hikes · 8.4 km · 3 h · ↑600 m`; the search,
Length, Time, Ascent and the map area filter them like stages; Fitness, Technique, station and weather don't.
A click opens the hike's panel.

### SF-12 Stages fail to load
1. In devtools, block the stage list request (`stages` in the data bundle) and reload.

**Expected:** the count reads "Could not load hikes"; the rest of the page still works.

### SF-13 Above fog
**Needs:** a bundle with the fog forecast (`just fog`), on a day with a sea of fog.
1. With the Fog layer off, look for **Above fog**.
2. Turn on the Fog layer (Weather → Fog), pick a hiking day the forecast covers, turn **Above fog** on.
3. Pick a day past the forecast; then turn the Fog layer off.

**Expected:** with the layer off there's no **Above fog** filter. On, it keeps the
hikes whose highest point is above the fog top where they are, or that have no fog there, and in overcast
only those whose highest point is above the clouds' top there (e.g. 6 Dec 2026: 730 of 887); the map and the list agree, and `fog=1` is in the link. A day without a forecast
greys it out ("No fog forecast for the hiking day") and all hikes are back; turning the layer off hides it and
all hikes are back.

### SF-14 Snow depth
**Needs:** a bundle with the snow model (`just snow`).
1. With the Snow layer off, look for **Snow**.
2. Turn on the Snow layer, pick a hiking day the model covers, drag **Snow depth** to 30 cm and more.
3. Set it to 0–0 (no snow); then pick a day past the model, then turn the layer off.

**Expected:** with the layer off there's no **Snow depth** filter; on, it works with the hiking day's
snow, as the layer on the map does ("Snow depth on the hiking day" over the range). The range keeps the hikes whose snow depth is in it:
the most along the way, at the trail's height, the same "… cm snow" as in the list sorted by **Best for this day**; the
map and the list agree, `snow=30-150` is in the link. A day past the model greys it out ("No snow model for the hiking day"), the layer off hides it; either
way all hikes are back.

### SF-15 A layer's filters follow the layer
1. Open a link with `fog=1` in it and the Fog layer off (e.g. `#fog=1&base=light&ov=trails`).
2. Turn on Fog in Weather.

**Expected:** at first no **Above fog** in the Filters drawer, the chip says **Filters**, the fog filter doesn't filter; with the layer on it
shows, on, and filters (with a hiking day the forecast covers).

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

### SF-18 The filter chip
1. Open the page with no filters in the link; look at the chip beside (on a phone under) the search box.
2. In the Filters drawer set **Length** to 5–15 km and turn **Favourites** on; close the drawer.
3. Open and close the results; then click the chip's **×**.
4. Switch to Cross-country skiing and do steps 2–3 with **Lit** and a length; then switch to Cycling.

**Expected:** the chip is always there, the results open or not, and says **Filters**. With two filters set it's red and says **Filters · 2**; × clears every
filter and it says **Filters** again. The ski trails' does the same. Cycling has no chip (it lists nothing).

### SF-19 Group the results by canton
**Needs:** a bundle with the cantons (`just export-static`, or `.venv/bin/python data/export/cantons.py` on the one
there).
1. Open the results (**Map area only** off, as the page opens).
2. Open the sort's menu (**Best ▾**) and turn **Group by canton** on; scroll down the list.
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

### SF-24 Walter's presets
**Needs:** Hiking, no filters set.
1. Click the chip **Filters ▾**, then **Easy going**.
2. Open the chip again and pick **Good workout**, then **Big day**; then pick **Big day** again.
3. Pick **Easy going**, copy the link and open it in a private window.
4. With **Big day** on, switch to Winter hiking, then to Cross-country skiing.

**Expected:** the menu says what each preset filters. The chip turns red with the preset's name and a ×, and the list and the map keep its hikes: Easy going ≤ 3 h, ↑ ≤ 300 m and easy (about 60), Good
workout 3–6 h and ↑ 300–1000 m (about 470), Big day ≥ 6 h and ↑ ≥ 1000 m (about 110). Picked again, it clears. The private window's chip says Easy going. In
Winter hiking the chip still says Big day, with ≥ 3 h 30 and ↑ ≥ 500 m (about 70, not an empty list); Cross-country skiing has the same three, by length, none on.

### SF-25 Presets in the drawer, and one of your own
**Needs:** a fresh profile, Hiking.
1. Chip → **All filters…**; open the pull-down menu under **Preset** and pick **Easy going**; then pick **Fitness** medium.
2. Click **Save as preset…**, type `easy going`, then `Sunday`, and **Save**.
3. Click **Clear**, then pick **Sunday** in the menu; reload; open the chip.
4. Change another filter, **Save as preset…**, type `sunday` and **Replace**.
5. Open the menu, click the × beside Sunday, cancel; again, and confirm.

**Expected:** the menu closes on a pick and names Easy going, the sliders below are set; with a filter changed it says None: your own filters, the chip counts the filters, and **Save as preset…** shows. `easy going` can't be saved (one of
Walter's). Sunday is listed after Walter's three, on, the chip says Sunday; Clear and back, it sets the same filters, also after the reload. Replace keeps
one Sunday, with the new filters. The × asks first; deleted, its filters stay set. Escape with the menu open closes only the menu.

### SF-26 The Filters drawer
1. Open it; open the results (on a desktop); drag a slider, then press Escape with the slider still focused.
2. Open it again and click the **Layers** tab; then on a phone with a hike open, chip → **All filters…**.

**Expected:** the list, the map and the count at the foot follow the slider. Escape closes the drawer. Layers takes its place; Filters has no tab of its own.
On a phone the drawer opens over the hike's card, nothing showing through it.

### SF-27 Searching the cycling routes

**Needs:** `ways/rides.json` in the bundle (`just ways`).

1. Open `#activity=cycling`, close the good rides and click the lens.
2. Type "rhein zürich"; clear it, type "2".
3. Click a whole route, close it; click one of its stages.
4. Sort by **Length**; type "Chur" and pick the place.
5. The same on a phone.

**Expected:** the routes by number, a long one first whole ("whole route, 9 stages") then by stage; the words narrow the list, not the map; a click opens
that route or stage, the map going to it; by length only the days' rides, the shortest first; with the place "Routes near Chur", the nearest first, each with its km from it.

### SF-28 The cycling routes' filters

**Needs:** `ways/rides.json` in the bundle, made with the surfaces (`just ways`).

1. Open `#activity=cycling`, close the good rides; chip → **Easy going**; open the results.
2. Chip → **All filters…** → **Clear**; pick **Mountain bike routes**, **Single trail**, then **None** on busy roads.
3. Reload the page; open **Good rides**.
4. The same on a phone.

**Expected:** the list, the count at the foot and the lines on the map follow each filter; no whole route with a filter about a day's ride; the filters are in the link and
back after the reload; the good rides are only mountain bike routes.
