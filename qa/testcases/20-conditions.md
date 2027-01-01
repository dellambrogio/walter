# 20 Weather: the weather, the snow and the light on the map

The tab **Weather** is the map with the day (today and the next five) and the hour (five, with **▶**) always in view, and the weather's layers as tiles (**Weather**, **Sun**, **Shadow**, **Clouds**, **Fog**, **Snow**, **Fresh snow**, **Avalanches**, **Wind**), several together if you like: on a phone in a sheet from the **Layers** button, in a wide window in the column.
"Weather tab → **Fog**" here and in the other files is: that tab, then that tile.
More on the fog in 11, the clouds in 17, the sun in 18, the wind in 14.

Needs, for all: a fresh forecast (`just weather`).

### CO-01 Find a hike by the weather
1. With all of Switzerland in view, open the tab **Weather**. Move the map.
2. On a phone tap **Layers**. Switch on and off each tile, and some together (Sun and Fog; Snow and Wind); close the sheet, move the hour.
3. Tap the last day. Then back on tomorrow, with Sun, zoom in and tap a hike in the sun; open **Explore** (in a wide window **Hikes**), then **Plan for** that day.
4. Open **Explore** (in a wide window **Hikes**), then **Weather** again.

**Expected:** 1: the day, the hour, and the weather's symbols, the sun, the clouds and the fog on the map (in a browser where nothing was picked there before), no canton bubbles; the map can still be moved. 2: no base maps nor other layers of the map; the sheet covers the tabs and the day and the hour, as Explore's does. All those on are on the map, each tile tapped says what it shows, and the colours are explained in **Legend** there (in a wide window under the tiles; the weather's symbols need none); with only Snow,
Fresh snow or Avalanches on, the hours are greyed out; with none, "No weather layer is on". 3: a condition without a forecast for that day says until when it goes, and nothing of it is on the map. The hike is marked on the map, without its card, the weather still on it; its card is in Explore; Plan has tomorrow as its day. 4: no weather on the map; then it's as it was left.

### CO-03 The day and the hour always in view
1. Weather tab, with and without a webcam open. Pick another day and hour each time.
2. Turn the phone on its side; make a wide window narrow (760 px).

**Expected:** the day and the hour are always there, whole and to tap: above a phone's tabs, the card on them; at the bottom of a wide window's map, covering no notification, + and − nor the ©.

### CO-02 What each activity has
1. Open the tab Weather in Hiking, Winter hiking, Cycling and Cross-country skiing.
2. Pick Snow and Wind and another day, open another tab, reload and open Weather again.

**Expected:** 1: all nine tiles, but Cycling has no Fresh snow and no Avalanches. 2: as it was left, the legend too.

### DL-15 Snow depth
**Needs:** winter (Nov-May), when the stations report snow; a fresh `just snow` (`data/processed/static/snow/`, made today).
1. In Winter hiking, Weather tab → **Snow** (Weather off); look at the whole of Switzerland, then zoom in on the Gotthard or Davos.
2. With a mouse, hover a dot with a number, then a small grey one.
3. Turn **Weather** on too.
4. Pick tomorrow, then the last day.

**Expected:** a dot per station that measured in the last three days, coloured by the depth (pale blue for a few cm,
deeper blue, then violet past 1 m), the cm on it; stations without snow are small grey dots without a number. Under the trails, a see-through wash of the same
colours where the model has snow: the valleys (the Rhône, the Rhine, Ticino) stay clear and follow the map, not
shifted. The tip gives the station and its height, "45 cm of snow" (or "No snow"), and when it was measured. With Weather on, a weather symbol that would cover a snow dot
is left out. Tomorrow the wash changes (the model's), the dots don't (they are measured); on a day past the model (it goes four or five days ahead) the panel says until when it goes.

### DL-16 Snow depth without the model's files
**Needs:** `data/processed/static/snow/` renamed.
1. Weather tab → **Snow**.

**Expected:** the panel says there's no forecast; nothing breaks, and the other conditions still work.

### DL-21 The shadows and the hours
1. Weather tab: only **Shadow** on, a day in December; zoom to the Bernese Oberland (Lauterbrunnen, zoom 11); tap 10:00, then 16:00.
2. Turn 3D on and tap a few hours.
3. Tap **▶**; let it run; tap it again, then **❚❚** halfway, then an hour.
4. Switch Shadow off, with Weather on.

**Expected:** 1: "Sunrise …, sunset …" of the day; the relief shaded from where the sun is, and the mountains' shadows: at 10:00 they fall north-west, Lauterbrunnen's valley floor and the north slopes in shadow, a soft-edged dark grey wash, on the lakes too; at 16:00 north-east, longer. The trails, names and
cards stay readable and clickable. 2: the sky turns with it. 3: the hours go by from the one picked to the last and stop there; ▶ again starts from the first; each hour stays until the map has drawn it (with the network slowed, Play slows down rather than going on over a half-drawn map). 4: the plain map
again: an hour picked alone doesn't light it (regression).

### DL-24 The fog of the hour
**Needs:** a day the fog forecast covers (today or tomorrow; `just fog` locally).
1. Weather tab → **Fog**; tap 08:00, then 14:00.

**Expected:** the fog on the map and the panel's "Fog up to …" follow the hour (where the forecast changes). The map isn't lit differently (Shadow off).

### DL-25 Avalanche danger
**Needs:** internet (the bulletin is the bundle's copy, `just avalanches`, or asked from the SLF when that's old), in the season (November to May).
1. In Winter hiking, Weather tab → **Avalanches**, today; the whole of Switzerland in view.
2. With a mouse, hover a region away from the trails (e.g. Ticino), then one on a snow trail. Click a region away from the trails.
3. Pick a day 3 days ahead.

**Expected:** 1: the warning regions are coloured by today's danger level, see-through over the map and under the
trails: pale green low, yellow moderate, orange considerable, red high (the same as SLF's bulletin map today),
with thin grey borders; the panel has the levels 1 to 5 and SLF’s bulletin ↗. 2: the region's name, "Danger 3+ · Considerable" (its level and subdivision)
and a line per avalanche problem (e.g. "Wind slab · above 2'200 m · N, NE, E"); over a trail the trail's tip wins. Where the bulletin rates the morning and the afternoon apart (mostly wet snow in
spring), the label has both, its colour is the higher one's. A click opens SLF's bulletin page in a new tab. 3: "Avalanches: no bulletin for this day yet", and the map shows no danger: an old level must never show for a later day (tomorrow has one once the evening's bulletin is out).

### DL-38 Fresh snow
**Needs:** winter, a day after snowfall somewhere in Switzerland; MeteoSwiss's files reachable.
1. In Winter hiking, Weather tab → **Fresh snow** alone.
2. Hover a badge with a number, then a small grey one.
3. Turn **Snow** on too, hover a badge and the dot under it; turn Snow off again.

**Expected:** 1: a rounded badge per station with the fresh snow ("+27"), coloured as the snow depth's classes; stations without
are small grey squares; the panel says it's the last 24 hours. 2: the station and its height, "27 cm of fresh snow in 24 hours" (or "No fresh snow in 24 hours") and
when it was measured. 3: the badges move above the dots, both readable, each with its own tip; then back on their stations.

### DL-40 Avalanche accidents
**Needs:** the season (from November), with at least one accident in the SLF's list; the bundle's `accidents/index.json` from today (`just accidents`).
1. In Winter hiking, Weather tab → **Avalanches**, today; the whole of Switzerland in view.
2. Hover a diamond, then the region beside it. Click the diamond.
3. Zoom to one at zoom 10, then 12; again on a phone, and tap it there.
4. Block or remove `accidents/index.json`, reload with Avalanches on.

**Expected:** 1: a small diamond with an exclamation mark at each of this season's accidents, as many as in the SLF's list; black where someone
died, white otherwise; the panel explains it ("◆ accident this season"). 2: "Avalanche accident · 12 Dec 2026", the place and canton, how many were caught, fully buried and died, what they were
doing, the height and the slope, and the danger forecast that day, each only where reported; over the region, the region's tip.
The click opens the SLF's list in a new tab, and not the bulletin too. 3: the date and the place beside it, at zoom 10 where there's room, from 12
always; the tap opens the list. 4: the regions as before, no accidents, no error.
