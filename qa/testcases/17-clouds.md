# 17 Clouds

The clouds animated on the map (**Layers** → Weather → **Clouds**): MeteoSwiss's ICON-CH1 forecast (ICON-CH2's for days
3-5), converted with `just clouds` into the bundle. Clouds drift as a grey wash, darker rain and snow clouds where it
falls (bigger and darker the harder), storms flash. In 2D only the clouds; in 3D (tilted) the clouds float above the
ground and the rain and snow fall from them.

Needs, for all: a fresh `just clouds` (`data/processed/static/clouds/`, made today) and the dev server. Best on a day
with rain or snow in the forecast; on a dry day only RS-01, RS-04 and RS-05 have something to show (the cloud wash,
the legend's "none").

### RS-01 The tile
1. Open Weather in **Layers**, in Hiking, in Winter hiking, in Cycling and in Cross-country skiing.

**Expected:** in each, **Clouds** (a cloud with rain, blue) comes after Weather and Sunlight.

### RS-02 Rain and snow clouds in 2D
1. Turn **Clouds** on, the day set to one with rain or snow in the forecast (the legend's "up to … mm/h"); the whole of
   Switzerland in view, then zoom 11 over an area with rain.

**Expected:** only clouds, nothing falling. Where it rains or snows, darker clouds with soft edges drift slowly; the
heavier the rain (the legend's heaviest), the bigger and darker they are; light rain is a few small pale ones. Zoomed
in they stay visible (fainter); the plain cloud wash elsewhere fades so the map stays readable.

### RS-03 Rain and snow in 3D
1. As RS-02, then **3D** and tilt the map steeply (over 30°) over the rain, then over the Alps where it snows; Settings →
   **Animate map** off, then on.
2. **Layers** → **Animation** → **Rain and snow** off, then on.

**Expected:** the clouds float above the ground in up to three layers: low ones at their own height (lower in a
valley under stratus, never more than ~2,000 m above the ground), lighter mid ones above the mountains, thin pale high
veils far above. Each layer looks soft, with some depth, not a flat sheet: no hard line where a mountain rises
through the clouds (at most faint soft bands), no straight edge across the sky where the forecast's area ends, and
far off towards the horizon the sheets fade instead of turning into a solid band. With Animate map off, nothing falls: the clouds alone. With it on, the rain falls as streaks, a little
slanted (all the same way, the way the clouds drift), from the dark low rain clouds' base to the ground: only under them, nowhere else (no rain under a light cloud or a clear sky), more streaks and
longer the harder it rains. The snow drifts down as flakes under the snow clouds. The mountains in front hide what's
behind them, and towards the horizon the particles fade out. Tilted less than 30°: clouds only, as in 2D. 2: off, nothing falls and the clouds still drift; on, it falls again.

### RS-04 Clouds and storms
1. With Clouds on, a day with cloud cover (and, if the forecast has one, a thunderstorm: the legend says
   "Thunderstorm, flashes"); zoom out to the whole country, then in to zoom 14.

**Expected:** the cloudy areas are a soft grey wash with lighter and darker patches that drift slowly; zoomed in it
fades so the map stays readable. Over a storm the wash is darker and now and then a soft, round flash lights it (never
a square).

### RS-05 The hour, the day and the legend
1. With Clouds on, open the legend (the handle on the right edge).
2. Change the hour under Time (the dock's clock) (e.g. 08:00, then 16:00), pick tomorrow, then a day six days ahead.
3. Turn Clouds off.

**Expected:** the legend has a **Clouds** section: Rain (up to … mm/h, or "none"), Snow, Clouds, Thunderstorm,
"A model forecast, not radar", and the day and hour shown (the nearest of 08, 10, 12, 14, 16). The map follows the hour
and the day. Six days ahead nothing falls; the legend stays closed, and opened it says "No forecast for <day> (until <the last
day>)". Its foot names "Clouds: MeteoSwiss (ICON-CH1, run …)". Off: nothing is drawn and the section is gone.

### RS-06 The weather symbols: the day, or the hour
1. Turn **Weather** and **Clouds** on, a day with rain in the forecast (see RS-02), no time picked in the dock, the whole
   of Switzerland in view. Hover a few symbols.
2. Pick a time in the dock (e.g. 08:00, then 16:00).
3. Tap the hour picked again (no time); then pick a day six days ahead and a time.

**Expected:** 1. MeteoSwiss's symbol for the daytime: a day whose rain falls only at night shows sun or clouds, not
rain (regression: any day with 1 mm or more showed rain); the tooltip has no "(model)" line. 2. the symbols change
with the hour and match the Clouds layer at that hour (rain or snow under its rain clouds); the tooltip says
"Symbol: at 08:00 (model)". 3. back to the day's symbols; six days ahead, the day's symbols with a time too (the model
doesn't reach it).

### RS-07 The clouds stay on the map when it's dragged (regression)
1. Turn **Clouds** on, a day with cloud cover, zoom 9 over the Plateau (2D). Note a cloud patch next to a town.
2. Drag the map slowly north and south (a few hundred px each way), then east and west.

**Expected:** the clouds move with the map, as if painted on it: the patch stays by its town and keeps its shape
while you drag; only their own slow drift moves them. Regression: dragging north or south changed the clouds' shapes
under the finger (their size was measured at the view's centre).
