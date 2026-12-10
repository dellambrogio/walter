# 11 Fog

The sea of fog (dock → Weather & views → **Fog**): MeteoSwiss's ICON-CH1 forecast, converted with `just fog` into the
bundle. In 2D the areas under the fog are pale blue-grey and overcast areas a white-grey cloud cover; in 3D the fog is a white surface
at its top, with the mountains coming out of it.

Needs, for all: a fresh `just fog` (`data/processed/static/fog/`, made today) and the dev server. The forecast covers
today and tomorrow (about 07:00 to 18:00 Swiss time). The cases are best run on a fog day (autumn, winter: the Plateau
under fog); on a day without one, FG-02 and FG-04 have little to show.

### FG-01 The tile
1. Open Weather & views in the dock, in Hiking; then in Winter hiking.
2. In a custom preset made before Fog existed, open the Presets editor.

**Expected:** in both, **Fog** (a peak over a sea of fog) is right after Weather. The older custom preset lists Fog
under **Not in this preset**, and can add it to a folder.

### FG-02 The fog in 2D
1. Turn **Fog** on, the day set to today; Light base map, the whole of Switzerland in view.
2. Zoom in to the Napf or the Jura foot at zoom 11-12.

**Expected:** a note above the dock: "Fog top ~… m · <today> 10:00" (with "· overcast in places" on such a day). The
Plateau and the valleys up to about that height are pale blue-grey, the hills and the Alps above it are not; overcast
areas are a mottled white-grey cloud cover (lighter and greyer patches, the same across tiles and zooms, no tile
seams), mountains included, its edge frayed rather than a straight line (no rectangle around Switzerland on an
overcast day). Zoomed in, the fog's edge follows the slopes' contours (not 1 km
squares); the trails and hikes stay on top of it, sharp. The fog fades out at the edge of its area (no straight cut
at the border of France or Germany). It compares with sunmap.ch's map of the same morning: same regions in fog.

### FG-03 The day and the note
1. With Fog on, pick tomorrow in the hiking day (calendar), then a day three days ahead.
2. Tap the note.
3. Turn Fog off.

**Expected:** tomorrow shows tomorrow's fog (the note's day and its top change); three days ahead the map has no fog
and the note says "No fog forecast for <day> (until <tomorrow>)". Tapping the note shows "Source: MeteoSwiss (ICON-CH1),
run <time>". With Fog off the note goes. About lists MeteoSwiss for the fog.

### FG-04 The sea of fog in 3D
1. With Fog on, today, switch to **3D**, Aerial base map; look at the Napf or the Rigi from the side, then from above.
2. Turn the map around for a few seconds; switch back to 2D.

**Expected:** a smooth white, slightly see-through surface lies at the fog top over the Plateau; the hills and the
Alps rise out of it, and those in front of it hide it (it never draws over a mountain nearer than it). Its edge fades
out, without blocks at a normal hiking distance (close up, a fine stepping of the fade can show). Overcast areas have the
same mottled cloud cover on the ground and, where their clouds' top is below 4,000 m, a greyer, more see-through
surface at that top, the summits above it coming out of it (a deck higher than that isn't drawn). The map turns as smoothly as without Fog. Back in 2D the surface goes and the 2D fog is back.

### FG-05 No forecast
Needs: `data/processed/static/fog/` renamed (or a deployed site without fog files).
1. Turn **Fog** on.

**Expected:** the note says "Fog forecast not available"; nothing else changes, nothing breaks.

### FG-06 Fog and the link
1. With Fog on, copy the link; open it in a private window.

**Expected:** the map opens with Fog on (`ov=…fog…`), the same day's fog.

### FG-07 No squares in the 3D fog and cloud deck
Regression: the forecast's fog and overcast are yes or no per ~1 km cell, and the surfaces faded out over one cell, so
each clearing and notch showed as a sharp square hole or patch.
Needs: a day with patchy overcast over the Alps (e.g. a winter day with "Overcast" in the note).
1. With Fog on, in 3D with the Aerial base map, look at the Alps from the side at zoom 11-13 (e.g. over the
   San Bernardino, Rheinwaldhorn to Splügen), then closer.

**Expected:** the sea of fog's and the cloud deck's edges fade softly over a few km, rounded, and follow the
mountains; a clearing in the clouds is a soft, round gap. No square holes, square patches of ground or white
squares anywhere, also when the map turns.

### FG-08 The note above the mode bar
Regression: the fog note (and the wind note) sat where the mode bar goes, so a stage's mini dock, Edit's bar or
Preview's bar covered it.
1. Turn **Fog** and **Wind** on (both notes show). Open a stage (e.g. `#stage=1.05`).
2. Close it; Dock → My Hikes → **Draw new hike**.
3. On a computer and on a phone (a phone with the panel folded down).

**Expected:** with the mini dock or Edit's bar showing, the fog note sits just above the bar and the wind note above
it, nothing covered; tapping the fog note still opens its source. With no bar they're back just above the dock.
