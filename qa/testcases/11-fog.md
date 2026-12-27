# 11 Fog

The sea of fog (**Layers** → Weather → **Fog**): MeteoSwiss's ICON-CH1 forecast (ICON-CH2's for days 3-5), converted with `just fog` into the
bundle. In 2D the areas under the fog are coloured, and overcast areas a lighter cloud cover; in 3D the fog is a surface
at its top, with the mountains coming out of it. Its colour goes with the base map: dark grey on Light Base Map and Winter Base Map, mid grey
on National Map, near white on Imagery Base Map.

Needs, for all: a fresh `just fog` (`data/processed/static/fog/`, made today) and the dev server. The forecast covers
5 days (06:00 to 18:00 Swiss time; today from the run's first hour): ICON-CH1 to its last hour (tomorrow morning or
evening), ICON-CH2 after it. The cases are best run on a fog day (autumn, winter: the Plateau
under fog); on a day without one, FG-02 and FG-04 have little to show.

### FG-01 The tile
1. Open Weather in **Layers**, in Hiking; then in Winter hiking.
2. In a custom activity made before Fog existed, open the Activities editor.

**Expected:** in both, **Fog** (a peak over a sea of fog) comes after Weather, Sunlight and Clouds. The older custom activity lists Fog
under **Not in this activity**, and can add it to a folder.

### FG-02 The fog in 2D
1. Turn **Fog** on, the day set to today (in the evening, when today's hours are over, to the next day marked with fog); Light Base Map, the whole of Switzerland in view.
2. Zoom in to the Napf or the Jura foot at zoom 11-12.

**Expected:** the map legend (the **Legend** handle on the right edge, tapped): "<the day> 10:00" and a **Fog** section, its swatches in the map's colours:
"under fog, top ~… m" (dark grey), with "overcast in places" (light grey) on such a day. The
Plateau and the valleys up to about that height are dark grey, the hills and the Alps above it are not; overcast
areas are a mottled light grey cloud cover (lighter and greyer patches, the same across tiles and zooms, no tile
seams), mountains included, its edge frayed rather than a straight line (no rectangle around Switzerland on an
overcast day). Zoomed in, the fog's edge follows the slopes' contours (not 1 km
squares, no straight cuts: regression, look north of Biel and at Corgémont), up a side valley too; on flat ground it thins out softly; the trails and hikes stay on top of it, sharp. The fog and the overcast fade out softly
over ~30-40 km past the border, around the country's shape (regression: no rectangle, no straight cut across France or Germany), and are whole up to the border (Geneva, Schaffhausen, Chiasso). It compares with sunmap.ch's map of the same morning: same regions in fog.

### FG-03 The day and the legend
1. With Fog on, pick tomorrow in the hiking day (calendar), then a day three days ahead, then one seven days ahead.
2. Open the legend (the handle on the right edge).
3. Turn Fog off.

**Expected:** tomorrow shows tomorrow's fog (the legend's day and the top change); three days ahead too, blockier
(~2 km), the legend's day and hour followed by "· ICON-CH2, ~2 km"; the calendar marks 5 or 6 days with the fog's blue bar
(the forecast can end early on a 6th morning: that day shows its last hour, e.g. 07:00, whatever the hour picked).
Seven days ahead the map has no fog; the legend stays closed, and opened its Fog section says "No forecast for <day> (until
<the last marked day>)". Its foot shows "Fog: MeteoSwiss (ICON-CH1, run <time>; from <day> ICON-CH2, run <time>)". With Fog off the legend keeps only its Scale (and Wind's row, if Wind is on). ☰ Walter → Data lists MeteoSwiss for the fog.

### FG-04 The sea of fog in 3D
1. With Fog on, today, switch to **3D**, Imagery Base Map; look at the Napf or the Rigi from the side, then from above.
2. Turn the map around for a few seconds; switch back to 2D.

**Expected:** a smooth near white, slightly see-through surface lies at the fog top over the Plateau; the hills and the
Alps rise out of it, and those in front of it hide it (it never draws over a mountain nearer than it). Its edge fades
out, without blocks at a normal hiking distance (close up, a fine stepping of the fade can show). Overcast areas have the
same mottled cloud cover on the ground and, where their clouds' top is below 4,000 m, a greyer, more see-through
surface at that top, the summits above it coming out of it (a deck higher than that isn't drawn). The map turns as smoothly as without Fog. Back in 2D the surface goes and the 2D fog is back.

### FG-05 No forecast
Needs: `data/processed/static/fog/` renamed (or a deployed site without fog files).
1. Turn **Fog** on.

**Expected:** the legend's Fog row says "forecast not available"; nothing else changes, nothing breaks.

### FG-06 Fog and the link
1. With Fog on, copy the link; open it in a private window.

**Expected:** the map opens with Fog on (`ov=…fog…`), the same day's fog.

### FG-07 No squares in the 3D fog and cloud deck
Regression: the forecast's fog and overcast are yes or no per ~1 km cell, and the surfaces faded out over one cell, so
each clearing and notch showed as a sharp square hole or patch.
Needs: a day with patchy overcast over the Alps (e.g. a winter day with "overcast" in the legend).
1. With Fog on, in 3D with the Imagery Base Map, look at the Alps from the side at zoom 11-13 (e.g. over the
   San Bernardino, Rheinwaldhorn to Splügen), then closer.

**Expected:** the sea of fog's and the cloud deck's edges fade softly over a few km, rounded, and follow the
mountains; a clearing in the clouds is a soft, round gap. No square holes, square patches of ground or white
squares anywhere, also when the map turns.

### FG-08 The legend clear of the mode bar
Regression: the fog note (and the wind note, now both the map legend) sat where the mode bar goes, so a stage's mini dock, Edit's bar or
Preview's bar covered it.
1. In Cross-country skiing, turn **Fog** and **Wind** on and open the legend (it has both sections; Wind is only in this
   activity). Then switch to Hiking, turn **Fog** on and open a stage (e.g. `#stage=1.05`).
2. Close it; still in Hiking (Winter hiking, Walter's start in winter, has no New hike), **My Hikes** (its tab on the right edge) → **+ New hike**.
3. On a computer and on a phone (a phone with the panel folded down).

**Expected:** on a computer the legend stays with the stage open, and while drawing: open, the panel and its bar are to its
left; closed, its tab is on the right edge, halfway down. On a phone the tabs are above the
panel's sheet, gone with it whole. Nothing covers Edit's bar, and the bar covers nothing.

### FG-09 The map legend
1. Turn **Fog** on, in 2D; tap the **Legend** handle on the right edge; switch to 3D; then back to 2D.
2. Turn **Wind** on as well (only in Cross-country skiing: switch to it first, and turn Fog on there).
3. Close the legend (× or the handle); reload; turn Fog off and on again.
4. With the legend closed, pick a hiking day past the forecast (in 3 days).
5. Open a stage (on a phone, its card at the bottom), a ski trail or a webcam; close it.

**Expected:** closed, only a small handle with "Legend" written down it (top to bottom), on the right edge halfway
down. A tap slides a drawer the whole height of the screen in from the right (over what's there, the handle on its
left edge), × or the handle slides it out again. In it "Legend", the day and hour, a **Fog** section with swatches
in the map's colours: 2D "Under fog, top ~… m" (dark grey on the Light Base Map) and "Overcast…" (lighter grey), 3D "Sea of fog" (dark grey)
and the cloud deck's grey; with Wind on a **Gusts** section, a row per band (20-40 … 80+ km/h). The day and hour once
while both layers show the same hour (else in each section, the top says "Forecast"). Then **Scale**, the map's scale bar
(e.g. "20 km"), changing as the map zooms; at the bottom one source per layer, with its run. With Fog and Wind off
the legend is still there, with only the Scale. It starts closed and stays as left: it never opens by itself, not on a day without a forecast
(opened, it says "No forecast for <day> (until …)") nor when Fog or Clouds is turned on as the app starts (regression: on a
phone it opened by itself). On a phone the drawer is most of the width. While a stage, trail, centre or
webcam is open, on a computer the legend stays, open or closed, with the panel to its left (FG-08); on a phone its tab is above the
panel's sheet; on a tablet it's gone, handle and drawer, and back when that closes. A screen reader reads "Map layers, legend and My Hikes" (without My Hikes
in Cross-country skiing) for the drawers, "Legend" for the legend in it, the handle as a button that shows or hides it.

### FG-10 The fog's and the clouds' colours on each base map
**Needs:** a day with fog or overcast, and clouds, in the forecast.
1. Turn **Fog** on, the legend open; in **Layers**, go through the base maps: Imagery Base Map, Light Base Map, Winter Base Map, National Map, National Map Winter.
2. The same with **Clouds** on and Fog off.
3. Both again in **3D**.

**Expected:** fog and clouds stand out on every base map: dark grey on Light Base Map, Winter Base Map and National Map Winter, mid grey on National Map, near
white on Imagery Base Map; the clouds that rain or snow stay the darkest. The colours change with the base map, without a
reload, and the legend's swatches with them. In 3D the sea of fog is there on each (it was missing with deck.gl 10), its edge fading
out without a white rim, the hills in front of it hiding it; the lifts' cables (Lifts on) and an opened route's
vehicles (MP-10) show in 3D too.
