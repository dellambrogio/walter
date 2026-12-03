# 01 Search and filters

### SF-01 Results open from the search
**Needs:** the page freshly loaded.
1. Click **Walter** (☰) left of the search box.
2. Click it again (‹).
3. Click into the search box.

**Expected:** the results list opens under the search, shows a count like `123/887` and closes again; focusing
the search box opens it too.

### SF-02 Search by word start, without accents
1. Type `zurich` in **Search hikes and places**.
2. Replace it with `burg`.
3. Replace it with a route number, e.g. `5`.

**Expected:** `zurich` finds stages with Zürich in the route, start or end name; `burg` finds Burglauenen
(every word typed starts a word of a name); the route number lists that route's stages. The map shows only the
matching stages.

### SF-03 Range chips: Distance, Time, Ascent
1. Click the **Distance** chip, drag the minimum to 10 km and the maximum to 15 km.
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
1. Open **Fitness**, untick all grades but one.
2. Untick the last one too.

**Expected:** the chip reads `Fitness: <grade>`, then `Fitness: none` with no stages listed ("No hikes match.
Try widening a filter.").

### SF-06 Station, Transport and Whole day chips
**Needs:** a start station set; for Transport and Whole day, a bundle with travel times (local personal bundle).
1. Look at the chip row before and after setting the start station.
2. Set **From station** to ≤ 30 km.

**Expected:** **From station** appears only once a start station is set (its popover says
`From <station> (straight line)`); **Transport** and **Whole day** appear only when travel times exist. The list
shows `NN km away` and, with travel times, `OV 1 h 20 each way · day 9 h`.

### SF-07 Weather chips need a hiking day
1. With no hiking day, hover a weather chip.
2. Pick a hiking day in the dock's calendar, then press a weather chip (e.g. dry).

**Expected:** without a day the weather chips are disabled with the tip "Set a hiking day in the calendar
first"; with a day they filter the stages by that day's forecast and each result shows a forecast line.

### SF-08 Sort
1. Change **Sort by** through Distance, Time, Ascent, Name.
2. Set a start station and look at the options again.

**Expected:** the list reorders each time (Name: by route name, then stage number). **Distance from station**
shows only with a start station, **Travel (OV)** only with travel times.

### SF-09 Map area only
1. Zoom the map into one valley with the results open.
2. Untick **Map area only**.
3. Tick it again and pan to an area with no stages (e.g. a lake).

**Expected:** ticked, the count reads `listed/matching` (tooltip "N in the map area, of M matching the
filters") and follows the map; unticked it reads `M of 887 hikes`; in an empty area the list says "None in this
part of the map. Zoom out or move the map."

### SF-10 Hover and click a result
1. Hover a result.
2. Click it.

**Expected:** hovering highlights the stage on the map; clicking opens its panel and the map flies to it; the
result is marked selected.

### SF-11 My Hikes in the results
**Needs:** two saved My Hikes with different names (see 05).
1. Open the results with an empty search.
2. Type the first word of one hike's name.
3. Set **Distance** to exclude that hike.
4. Move the map away from it with **Map area only** ticked.

**Expected:** My Hikes come first, with the My Hikes colour and `My Hikes · 8.4 km · 3 h · ↑600 m`; the search,
Distance, Time, Ascent and the map area filter them like stages; Fitness, Technique, station and weather don't.
A click opens the hike's panel.

### SF-12 Stages fail to load
1. In devtools, block the stage list request (`stages` in the data bundle) and reload.

**Expected:** the count reads "Could not load hikes"; the rest of the page still works.
