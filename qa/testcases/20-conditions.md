# 20 Conditions: the weather, the snow and the light on the map

**Conditions**, at the top right of the map (after Layers), opens a panel: the conditions as tiles (**Weather**, **Sun**, **Shadow**, **Clouds**, **Fog**, **Snow**, **Fresh snow**, **Avalanches**, **Wind**), several together if you like, five hours with **▶**, and today and the next five days.
More on the fog in 11, the clouds in 17, the sun in 18, the wind in 14.

Needs, for all: a fresh forecast (`just weather`).

### CO-01 Find a hike by the weather
1. On Map with all of Switzerland in view, tap **Conditions**. Move the map.
2. Switch on and off each tile, and some together (Sun and Fog; Snow and Wind); move the hour.
3. Tap **Legend** in the panel's title, then again.
4. Tap the last day. Then back on tomorrow, with Sun, zoom in and tap a hike in the sun, then **Plan this hike**.
5. Back on Map, tap **Conditions**, then **Turn off**.

**Expected:** 1: the day, the hour and the weather's symbols on the map, no canton bubbles; the map can still be moved. 2: all those on are on the map; with only Snow, Fresh snow or Avalanches on, the hours are greyed out; with none, "Pick what the map shows". 3: the colours
are explained under the title (the weather's symbols need none), hidden, then shown again, and the tiles don't move. 4: a condition without a forecast for that day says until when it goes, and nothing of it is on the map. The hike's card opens with the weather still
on the map; Plan has tomorrow as its day. 5: the panel is back over the hike's card as it was left; turned off, the card, then the plain map with the bubbles once zoomed out.

### CO-03 The weather stays with the panel closed
Regression: closing the panel took the weather off the map.
1. On Map, **Conditions** → **Fog** alone, tomorrow, 10:00. Close the panel (its handle dragged down, or ×).
2. Tap the label at the bottom of the map. Switch **Wind** on too, close the panel with the **Conditions** button.
3. Open a hike on the map, then close it.
4. Tap **×** on the label. Tap **Conditions**, then **Turn off**.
5. Tap **Conditions**, switch every tile off, close the panel.

**Expected:** 1: the fog stays, the button still marked; the label says "Fog", the day and 10:00, and covers no notification. 2: the panel as it was left; then the label says "2 conditions". 3: on a phone the label makes room for the card and is back after it; the weather stays. 4: nothing of it on the map and no label, both times. 5: no label.

### CO-02 What each activity has
1. Open Conditions in Hiking, Winter hiking, Cycling and Cross-country skiing.
2. Pick Snow and Wind and another day, close it, reload and open it again.

**Expected:** 1: all nine tiles, but Cycling has no Fresh snow and no Avalanches. 2: as it was left, the legend too.

### DL-15 Snow depth
**Needs:** winter (Nov-May), when the stations report snow; a fresh `just snow` (`data/processed/static/snow/`, made today).
1. In Winter hiking, Conditions → **Snow** (Weather off); look at the whole of Switzerland, then zoom in on the Gotthard or Davos.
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
1. Conditions → **Snow**.

**Expected:** the panel says there's no forecast; nothing breaks, and the other conditions still work.

### DL-21 The shadows and the hours
1. Conditions: only **Shadow** on, a day in December; zoom to the Bernese Oberland (Lauterbrunnen, zoom 11); tap 10:00, then 16:00.
2. Turn 3D on and tap a few hours.
3. Tap **▶**; let it run; tap it again, then **❚❚** halfway, then an hour.
4. Switch Shadow off, with Weather on.

**Expected:** 1: "Sunrise …, sunset …" of the day; the relief shaded from where the sun is, and the mountains' shadows: at 10:00 they fall north-west, Lauterbrunnen's valley floor and the north slopes in shadow, a soft-edged dark grey wash, on the lakes too; at 16:00 north-east, longer. The trails, names and
cards stay readable and clickable. 2: the sky turns with it. 3: the hours go by from the one picked to the last and stop there; ▶ again starts from the first; each hour stays until the map has drawn it (with the network slowed, Play slows down rather than going on over a half-drawn map). 4: the plain map
again: an hour picked alone doesn't light it (regression).

### DL-24 The fog of the hour
**Needs:** a day the fog forecast covers (today or tomorrow; `just fog` locally).
1. Conditions → **Fog**; tap 08:00, then 14:00.

**Expected:** the fog on the map and the panel's "Fog up to …" follow the hour (where the forecast changes). The map isn't lit differently (Shadow off).

### DL-25 Avalanche danger
**Needs:** internet (the bulletin is the bundle's copy, `just avalanches`, or asked from the SLF when that's old), in the season (November to May).
1. In Winter hiking, Conditions → **Avalanches**, today; the whole of Switzerland in view.
2. With a mouse, hover a region away from the trails (e.g. Ticino), then one on a snow trail. Click a region away from the trails.
3. Pick a day 3 days ahead.

**Expected:** 1: the warning regions are coloured by today's danger level, see-through over the map and under the
trails: pale green low, yellow moderate, orange considerable, red high (the same as SLF's bulletin map today),
with thin grey borders; the panel has the levels 1 to 5 and SLF’s bulletin ↗. 2: the region's name, "Danger 3+ · Considerable" (its level and subdivision)
and a line per avalanche problem (e.g. "Wind slab · above 2'200 m · N, NE, E"); over a trail the trail's tip wins. Where the bulletin rates the morning and the afternoon apart (mostly wet snow in
spring), the label has both, its colour is the higher one's. A click opens SLF's bulletin page in a new tab. 3: "Avalanches: no bulletin for this day yet", and the map shows no danger: an old level must never show for a later day (tomorrow has one once the evening's bulletin is out).

### DL-38 Fresh snow
**Needs:** winter, a day after snowfall somewhere in Switzerland; MeteoSwiss's files reachable.
1. In Winter hiking, Conditions → **Fresh snow** alone.
2. Hover a badge with a number, then a small grey one.
3. Turn **Snow** on too, hover a badge and the dot under it; turn Snow off again.

**Expected:** 1: a rounded badge per station with the fresh snow ("+27"), coloured as the snow depth's classes; stations without
are small grey squares; the panel says it's the last 24 hours. 2: the station and its height, "27 cm of fresh snow in 24 hours" (or "No fresh snow in 24 hours") and
when it was measured. 3: the badges move above the dots, both readable, each with its own tip; then back on their stations.

### DL-40 Avalanche accidents
**Needs:** the season (from November), with at least one accident in the SLF's list; the bundle's `accidents/index.json` from today (`just accidents`).
1. In Winter hiking, Conditions → **Avalanches**, today; the whole of Switzerland in view.
2. Hover a diamond, then the region beside it. Click the diamond.
3. Zoom to one at zoom 10, then 12; again on a phone, and tap it there.
4. Block or remove `accidents/index.json`, reload with Avalanches on.

**Expected:** 1: a small diamond with an exclamation mark at each of this season's accidents, as many as in the SLF's list; black where someone
died, white otherwise; the panel explains it ("◆ accident this season"). 2: "Avalanche accident · 12 Dec 2026", the place and canton, how many were caught, fully buried and died, what they were
doing, the height and the slope, and the danger forecast that day, each only where reported; over the region, the region's tip.
The click opens the SLF's list in a new tab, and not the bulletin too. 3: the date and the place beside it, at zoom 10 where there's room, from 12
always; the tap opens the list. 4: the regions as before, no accidents, no error.
