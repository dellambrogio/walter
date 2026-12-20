# 18 Sunlight

The sunshine on the map (**Layers** → Weather → **Sunlight**): a soft, warm, pale gold light wherever the forecast has
sun at the hour shown. It's made from the Clouds layer's forecast (MeteoSwiss ICON-CH1 and ICON-CH2: low, mid and high
cloud cover) and the Fog layer's fog top, against the ground's height, so the peaks above a sea of fog are lit and the
valleys under it aren't. It's fainter when the sun is low, and gone after sunset. There are no rays or beams, in 2D or
3D.

Needs, for all: a fresh `just clouds` and `just fog` (`data/processed/static/clouds/` and `fog/`, made today) and the
dev server. Best on a day with sun in part of the country (the Weather layer's symbols show where).

### SL-01 The tile
1. Open Weather in **Layers**, in Hiking, in Winter hiking, in Cycling and in Cross-country skiing.

**Expected:** in each, **Sunlight** (a sun, amber) is right after Weather, before Clouds.

### SL-02 Sun between the clouds in 2D
1. Turn **Sunlight** on (the others off), the day set to one with sun in part of Switzerland; the whole country in view,
   then zoom 11 over a sunny area.

**Expected:** a pale gold wash where the forecast has sun, with soft edges (no squares, no hard line at the edge of the
forecast's area), none where it's overcast. Partly cloudy areas are fainter than clear ones. The map stays readable
under the wash: the trails, routes, labels and points are drawn over it, and their colours don't change.

### SL-03 Above the fog
1. As SL-02, on a day with a sea of fog in the forecast (the Fog layer's legend gives its top); zoom 11 over the edge of
   the fog in the Prealps or the Jura, with **Fog** on, then off.

**Expected:** the slopes and peaks above the fog top are lit, the ground under it isn't, the edge following the
terrain (up the valleys) like the fog's own edge. With Fog on, the fog covers the unlit ground and the lit peaks rise
out of it.

### SL-04 The hour and the sun's height
1. With Sunlight on, open **Time** in the dock and step through the day's hours, from the morning to after sunset; then
   press its Play.

**Expected:** the sunny areas change with the forecast's hours (8, 10 … 16 h), as the Clouds layer's do. The light is
weaker in the early morning and the late afternoon, and gone once the sun has set (the map plain, not tinted gold).
Stepping between minutes of the same forecast hour only fades the light; the map doesn't redraw its tiles.

### SL-05 3D
1. As SL-02, then **3D**, tilted over a sunny area in the Alps.

**Expected:** the light lies on the terrain, as in 2D: no rays, beams or glow in the sky. With Clouds on too, the lit
areas are where the clouds aren't.

### SL-06 The legend
1. Turn Sunlight on, open **Legend**; then pick a day past the forecast's last.

**Expected:** a **Sunlight** section with a gold swatch ("Sun, between the clouds and above the fog") and the day and
hour shown (once, with the other weather layers' when they agree), and the source (MeteoSwiss ICON) at the bottom.
Past the forecast: "No forecast for … (until …)" and nothing on the map.
