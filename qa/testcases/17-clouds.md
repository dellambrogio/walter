# 17 Clouds

The clouds on the map (**Weather** tab → **Clouds**, 20-conditions.md): MeteoSwiss's ICON-CH1 forecast (ICON-CH2's for days
3-5), converted with `just clouds` into the bundle. Clouds drift as a grey wash, darker rain and snow clouds where it
falls (bigger and darker the harder), storms flash. In 3D (tilted) the clouds float above the
ground. (The rain and snow falling need the map's animation, which has no switch now.)

Needs, for all: a fresh `just clouds` (`data/processed/static/clouds/`, made today) and the dev server. Best on a day
with rain or snow in the forecast; on a dry day only RS-04 and RS-05 have something to show.

### RS-02 Rain and snow clouds in 2D
1. Weather tab → **Clouds** alone, a day and hour with rain or snow (Weather's symbols show where); the whole of
   Switzerland in view, then zoom 11 over an area with rain.

**Expected:** only clouds, nothing falling. Where it rains or snows, darker clouds with soft edges; the
heavier the rain, the bigger and darker they are; light rain is a few small pale ones. Zoomed
in they stay visible (fainter); the plain cloud wash elsewhere fades so the map stays readable. Where the forecast's area ends, the clouds
fray out: no straight edge.

### RS-03 Clouds in 3D
1. As RS-02, then **3D** and tilt the map steeply (over 30°) over the rain, then over the Alps where it snows.

**Expected:** the clouds float above the ground in up to three layers: low ones at their own height (lower in a
valley under stratus, never more than ~2,000 m above the ground), lighter mid ones above the mountains, thin pale high
veils far above. Each layer looks soft, with some depth, not a flat sheet: no hard line where a mountain rises
through the clouds (at most faint soft bands), no straight edge across the sky where the forecast's area ends, and
far off towards the horizon the sheets fade instead of turning into a solid band. Tilted less than 30°: as in 2D.

### RS-04 Clouds and storms
1. With Clouds on, a day with cloud cover (and, if the forecast has one, a thunderstorm: the legend says
   "Thunderstorm"); zoom out to the whole country, then in to zoom 14.

**Expected:** the cloudy areas are a soft grey wash with lighter and darker patches; zoomed in it
fades so the map stays readable. Over a storm the wash is darker and never in squares.

### RS-05 The hour, the day and the legend
1. With Clouds on, look at the legend in the panel.
2. Tap 08:00, then 16:00, pick tomorrow, then the last day.
3. Switch Clouds off.

**Expected:** the legend has Rain and Snowfall, and Thunderstorm when the hour has one. The map follows the hour
and the day. A day past the forecast: "Clouds: no forecast yet, until …" and nothing on the map. Off: nothing is drawn.

### RS-06 The weather symbols of the hour
1. Weather tab → **Weather** and **Clouds**, a day with rain in the forecast (see RS-02), the whole
   of Switzerland in view. Tap 08:00, then 16:00. With a mouse, hover a few symbols.
2. Pick the last day.

**Expected:** 1: the symbols change
with the hour and match the clouds at that hour (rain or snow under its rain clouds; regression: any day with 1 mm or more showed rain). 2: where the forecast by the hour doesn't reach, the day's symbols.

### RS-07 The clouds stay on the map when it's dragged (regression)
1. Turn **Clouds** on, a day with cloud cover, zoom 9 over the Plateau (2D). Note a cloud patch next to a town.
2. Drag the map slowly north and south (a few hundred px each way), then east and west.

**Expected:** the clouds move with the map, as if painted on it: the patch stays by its town and keeps its shape
while you drag. Regression: dragging north or south changed the clouds' shapes
under the finger (their size was measured at the view's centre).
