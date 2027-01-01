# 11 Fog

The sea of fog (**Weather** tab → **Fog**, 20-conditions.md): MeteoSwiss's ICON-CH1 forecast (ICON-CH2's for days 3-5), converted with `just fog` into the
bundle. In 2D the areas under the fog are coloured, and overcast areas a lighter cloud cover; in 3D the fog is a surface
at its top, with the mountains coming out of it. Its colour goes with the base map: dark grey on Light and Winter, mid grey
on National map, near white on Satellite.

Needs, for all: a fresh `just fog` (`data/processed/static/fog/`, made today) and the dev server. The cases are best run on a fog day (autumn, winter: the Plateau
under fog); on a day without one, FG-02 and FG-04 have little to show.

### FG-02 The fog in 2D
1. Weather tab → **Fog** alone, today (in the evening tomorrow), 10:00; the base map Light, the whole of Switzerland in view.
2. Zoom in to the Napf or the Jura foot at zoom 11-12.

**Expected:** the panel's legend says "Fog up to … m" in the map's dark grey, with "Overcast" or "Overcast in places" (light grey) on such a day, "No sea of fog" without any. The
Plateau and the valleys up to about that height are dark grey, the hills and the Alps above it are not; overcast
areas are a mottled light grey cloud cover (lighter and greyer patches, the same across tiles and zooms, no tile
seams), mountains included, its edge frayed rather than a straight line (no rectangle around Switzerland on an
overcast day). Zoomed in, the fog's edge follows the slopes' contours (not 1 km
squares, no straight cuts: regression, look north of Biel and at Corgémont), up a side valley too; on flat ground it thins out softly; the trails and hikes stay on top of it, sharp. The fog and the overcast fade out softly
over ~30-40 km past the border, around the country's shape (regression: no rectangle, no straight cut across France or Germany), and are whole up to the border (Geneva, Schaffhausen, Chiasso). It compares with sunmap.ch's map of the same morning: same regions in fog.

### FG-03 The day and its forecast
1. With Fog on, pick tomorrow, then a day three days ahead, then the last one.
2. Switch Fog off.

**Expected:** tomorrow shows tomorrow's fog (the "Fog up to …" changes); three days ahead too, blockier (~2 km). A day past the forecast has no fog on the map, and the panel says "Fog: no forecast yet, until …" with the last day it has. Off, or with the panel closed and nothing open, no fog is left.

### FG-04 The sea of fog in 3D
1. With Fog on, today, switch to **3D**, the base map Satellite; look at the Napf or the Rigi from the side, then from above.
2. Turn the map around for a few seconds; switch back to 2D.

**Expected:** a smooth near white, slightly see-through surface lies at the fog top over the Plateau; the hills and the
Alps rise out of it, and those in front of it hide it (it never draws over a mountain nearer than it). Its edge fades
out, without blocks at a normal hiking distance (close up, a fine stepping of the fade can show). Overcast areas have the
same mottled cloud cover on the ground and, where their clouds' top is below 4,000 m, a greyer, more see-through
surface at that top, the summits above it coming out of it (a deck higher than that isn't drawn). The map turns as smoothly as without Fog. Back in 2D the surface goes and the 2D fog is back.

### FG-05 No forecast at all
**Needs:** `data/processed/static/fog/` renamed.
1. Weather tab → **Fog**.

**Expected:** "Fog: no forecast for this day"; nothing else changes, nothing breaks.

### FG-07 No squares in the 3D fog and cloud deck
Regression: the forecast's fog and overcast are yes or no per ~1 km cell, and the surfaces faded out over one cell, so
each clearing and notch showed as a sharp square hole or patch.
**Needs:** a day with patchy overcast over the Alps (e.g. a winter day with "Overcast in places" in the legend).
1. With Fog on, in 3D with the base map Satellite, look at the Alps from the side at zoom 11-13 (e.g. over the
   San Bernardino, Rheinwaldhorn to Splügen), then closer.

**Expected:** the sea of fog's and the cloud deck's edges fade softly over a few km, rounded, and follow the
mountains; a clearing in the clouds is a soft, round gap. No square holes, square patches of ground or white
squares anywhere, also when the map turns.

### FG-10 The fog's and the clouds' colours on each base map
**Needs:** a day with fog or overcast, and clouds, in the forecast.
1. In Explore (in a wide window Hikes), pick each base map in Layers in turn: Light, National map and Satellite in Hiking, then National map in Winter hiking; each time Weather tab → **Fog**.
2. The same with **Clouds** on and Fog off.
3. Both again in **3D**.

**Expected:** fog and clouds stand out on every base map: dark grey on Light and Winter hiking's National map, mid grey on Hiking's, near
white on Satellite; the clouds that rain or snow stay the darkest. The colours change with the base map, without a
reload, and the legend's with them. In 3D the sea of fog is there on each (it was missing with deck.gl 10), its edge fading
out without a white rim, the hills in front of it hiding it.
