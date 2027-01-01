# 01 Search, list and filters

The list is on the page **Hikes** (**Rides** in Cycling, **Ski trails** in Cross-country skiing): a tab at the bottom of a phone, in the column on the left in a wide window. Over it All, Cantons, Favourites and
My Hikes; then **Filters** and the presets; then how many there are, the button for cards or a list, and the sort. The search is the lens at the top on a phone, the box **Search hikes and places** in a wide window.

### SF-01 The lens and the search box
1. On a phone, on Explore, tap the lens at the top. Tap **×**.
2. Tap it again, type `rigi`; tap **Explore**.
3. Open a hike and look at the top row; then tap **Plan**.
4. In a wide window, click into the search box and type `rigi`.

**Expected:** 1: the box takes the whole row, with the keyboard up; then the lens again, with 3D and Layers. 2: at the first letter the page Hikes with the results, still typing in the same box; on Explore the lens
again, and “rigi” in the notice above the tabs. 3: nothing is cut off; on Plan there's the logo but no lens. 4: the list beside the map narrows as you type.

### SF-02 Search by word start, without accents
1. Type `zurich` in the search.
2. Replace it with `burg`.
3. Replace it with a route number, e.g. `5`.

**Expected:** `zurich` finds hikes with Zürich in the route, start or end name; `burg` finds Burgdorf and
Bürgenstock (every word typed starts a word of a name; ü matches u), not Laufenburg or Schwarzenburg; the route
number lists that route's stages. The map shows only the matching hikes.

### SF-03 The filters: Length, Time, Ascent
1. Hikes → **Filters**; drag **Length**'s minimum to 10 km and its maximum to 15 km.
2. Do the same for **Time** (e.g. ≤ 4 h) and **Ascent** (e.g. ≥ 500 m).
3. Click **Show N hikes**.

**Expected:** each says its value in place of "any"; the number in the button at the foot drops with each. Closed, the list has as many hikes as the button said, the map only
those, and the button over the list says **Filters · 3** in red.

### SF-04 Clear a filter, a canton, the search, or all of them
1. Set two ranges as in SF-03; drag one back to its ends; then click **Clear** at the top of the filters.
2. On Explore with all of Switzerland in view, tap a canton's bubble; tap **×** in the notice (on a phone above the tabs).
3. Tap a canton again, **See list**, then **Big day**; tap **Explore**, then **×** in the notice (in a wide window: the × in the canton's button, then Big day again).
4. In Hikes, search `zzzz`; tap **Clear search and filters**.

**Expected:** 1: the one is "any" again, then all of them. 2: the notice is gone; zoomed out, the bubbles are back. 3: the canton and the preset are both gone. 4: "No hikes match. Try another
word or fewer filters.", then all the hikes again.

### SF-05 Fitness and Technique grades
1. In Filters look at **Fitness**: no grade is pressed (any). Click one grade, then a second.
2. Unpress both, one after the other.

**Expected:** the first click presses only that grade; the second adds it, and the number of hikes follows. Unpressing the last one goes back to any: every hike is listed (nothing picked means any, never none).

### SF-06 The distance from the station
**Needs:** a start station to set.
1. Without a start station look at a hike in the list and at Filters; then set one (the logo → Settings → Start station) and look again.
2. Set **Distance from <station>** to ≤ 30 km.

**Expected:** 1: nothing about it at first. With the station each row has, whatever the sort, how long the way there takes among its figures ("1 h 15", with **travel** under it); Filters has **Distance from Zürich HB**, and the sort
**Nearest to Zürich HB**. 2: only the hikes nearby stay.

### SF-08 The sort
Regression: on a phone the Sort by sheet opened under the tabs, and after picking a place the list wasn't sorted by the nearest.
**Needs:** a start station.
1. In Hikes open the sort (**Best views**, or **Nearest** with a start station) and go through **Nearest**, **Shortest** and **Longest**; the same in Winter hiking.
2. Search `grindelwald`, pick the place under **Places**, and look at the sort and the list.
3. In Cycling and Cross-country skiing open the sort.

**Expected:** 1: the hikes with the best views first (Stoos (Klingenstock) → Stoos (Fronalpstock); in winter the Stoos - Panoramaweg Fronalpstock), then by each sort; on a phone the sheet is over the tabs and closes on a pick.
2: sorted by the nearest to Grindelwald, each hike with its distance from it; another sort can be picked. 3: no Best views there: Nearest first.

### SF-10 Hover and click a hike in the list
**Needs:** a desktop window.
1. Put the mouse on a hike in the list whose line is in view on the map.
2. Click it. Click the tab **Hikes**.

**Expected:** 1: its line stands out on the map. 2: its plan opens in the column and the map goes to it, the whole way in view beside the column; then the list, where it was scrolled to.

### SF-12 The hikes fail to load
1. In devtools, block the hikes' list (`stages.json`) and reload.

**Expected:** the list says "The hikes couldn’t be loaded"; the rest of the page still works.

### SF-16 Places: towns, regions and peaks
**Needs:** the network (swisstopo's search, api3.geo.admin.ch).
1. Search `säntis`; pick **Säntis** (Peak · AI · Schwende-Rüte) under **Places**.
2. Replace the search with `engadin` and pick the landscape (Alta Engadina or Oberengadin).
3. Clear the search. Switch to Cross-country skiing and search `davos`.

**Expected:** **Places** are listed above the hikes: three, then **More places** for the others (each with its kind and its canton or municipality; no buildings, roads or rail tracks); the hikes matching the text
still list under it. The peak: the map goes there, close up, with a red pin on the summit (on a phone the page changes to Explore and the keyboard closes).
The landscape: all of it is in view, without a pin. The place's name stays in the search; cleared, the place and its pin go. Ski trails and rides have places too.

### SF-17 Picking a place shows all the routes there (regression)
**Needs:** the network (swisstopo's search, api3.geo.admin.ch).
1. Search `bell`; pick **Bellinzona** (Municipality · TI) under **Places**.
2. Switch to Cross-country skiing, search `davos` and pick **Davos** (Municipality · GR).

**Expected:** the map around Bellinzona shows every hike there (the ViaGottardo, the regional and local routes), not only those whose name has a word starting with "bell"
(regression: the typed letters stayed and kept filtering the map, so most routes seemed gone); around Davos every ski trail shows.

### SF-19 The hikes by canton
1. Open Walter with all of Switzerland in view. Tap a canton's bubble on the map.
2. Zoom out. Hikes → **Cantons**; pick a canton.
3. Tap its **×** (its button beside Filters). Switch to Cycling.

**Expected:** at first a bubble with its number of hikes is on each canton that has some, none over another. 1: the map goes there, the bubbles give way to the hikes; on a phone a notice above the tabs says the canton and how many.
2: the cantons in alphabetical order, each with its number; picked, only its hikes are listed, under "N hikes in …", the canton in a red button. 3: all the hikes again. Cycling and Cross-country skiing have no Cantons.

### SF-20 The search and the place stay until they're cleared
**Needs:** the network (swisstopo's search, api3.geo.admin.ch).
1. Search `grindelwald` and open **Eiger Trail** from the list; go back to **Hikes**.
2. Under **Places** pick **Grindelwald** (Municipality · BE); open the first hike of the list and go back to **Hikes**.
3. Clear the search.
4. In Hiking draw a new hike with a point or two (My Hikes → New hike), then search `zermatt` in a wide window and pick the municipality.

**Expected:** 1: the search still says grindelwald, the list its hikes. Grindelwald is listed once for BE. 2: the list is by the nearest to Grindelwald, before and after. 3: all the hikes again, in the
order of before. 4: the drawing stays, with its points.

### SF-24 The presets
1. In Hiking, with no filters set, tap **Easy going** over the list; then **Good workout**, then **Big day**; then **Big day** again.
2. Tap **Easy going**, open **Filters** and pick **Fitness** medium.
3. With **Big day** on, copy the link and open it in a private window.
4. With **Big day** on, switch to Winter hiking, then to Cross-country skiing and Cycling.

**Expected:** 1: one at a time, in red, the list and the map with its hikes: Easy going ≤ 3 h, ↑ ≤ 300 m and easy (about 60), Good
workout 3–6 h and ↑ 300–1000 m (about 470), Big day ≥ 6 h and ↑ ≥ 1000 m (about 110). Tapped again, it's off. 2: no preset is red any more, Filters counts the filters. 3: Big day is on there too. 4: in
Winter hiking it's still Big day, with ≥ 3 h 30 and ↑ ≥ 500 m (about 70, not an empty list); the other two have the same three of their own.

### SF-26 The filters beside the map
1. On a phone open **Filters**, scroll to the end, close it with its handle; open it again and press the phone's Back.
2. In a wide window open **Filters**, drag a range, then drag and zoom the map; press Escape.

**Expected:** 1: a sheet from the bottom, the button with the number of hikes always in view at its foot; closed each time, the filters as set. 2: the filters are in the column, the map beside them can be moved and shows what they keep; Escape closes them.

### SF-27 Searching the rides
**Needs:** `ways/rides.json` in the bundle (`just ways`).
1. In Cycling open **Rides**. Search "rhein zürich"; clear it, search "2".
2. Open a whole route, close it; open one of its stages.
3. Sort by **Longest**; then search "Chur" and pick the place.

**Expected:** the routes and their stages, each with its kind, time, length, up and down; the words narrow the list; a click opens
that route or stage, the map going to it. With the place, the nearest first, each with its distance from it.

### SF-28 The rides' filters
**Needs:** `ways/rides.json` in the bundle, made with the surfaces (`just ways`).
1. In Cycling tap **Easy going**, then again.
2. **Filters**: pick **Mountain bike routes**, **Single trail**, then **None** on busy roads.
3. Reload the page; open **Plan**, pick a day and look at the suggested rides.

**Expected:** the list and the lines on the map follow each filter; no whole route with a filter about a day's ride; the filters are in the link and
back after the reload; the suggested rides are only mountain bike routes.

### SF-29 The list as cards
**Needs:** a start station.
1. In a browser new to Walter, open Hikes (cards at first); scroll down past 30. Open a card, close it.
2. **Favourites**, with a favourite and a hiked one. Reload, open Hikes.
3. The same in Winter hiking, Cycling and Cross-country skiing.
4. Tap **Show as a list** beside the sort, reload. Look at the suggested hikes in **Plan** (MP-16).

**Expected:** a row has the name, what it is and its canton, a small map of Switzerland with where it is, and its figures in bold with the word under each: time, long, up, down, technique, fitness and, with a start station, travel (a ski trail without heights
has no up and down). 1: a card is that same row, with the same texts and small map, and on top of it a wide map with the hike's line (with a spinner in its corner, then a 3D picture, on Satellite in Hiking and Cycling and on Light in Winter hiking and Cross-country skiing, and in the spinner's place a button **2D** that shows the flat map again, then **3D** for the picture, without opening the card, for the cards on the screen; the flat map stays on a phone that is slow, and with data saving on); more come while scrolling; closed, the cards again. 2: cards
too, also under Hiked, and still cards after the reload. 3: each with its own line on its map. 4: rows, also after the reload; Plan keeps its own choice.
