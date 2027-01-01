# 18 Sun

The sunshine on the map (**Weather** tab → **Sun**, 20-conditions.md): a soft, warm, pale gold light wherever the forecast has
sun at the hour shown. It's made from the clouds' forecast (MeteoSwiss ICON-CH1 and ICON-CH2: low, mid and high
cloud cover) and the fog's top, against the ground's height, so the peaks above a sea of fog are lit and the
valleys under it aren't. It's fainter when the sun is low, and gone after sunset. There are no rays or beams, in 2D or
3D.

Needs, for all: a fresh `just clouds` and `just fog` (`data/processed/static/clouds/` and `fog/`, made today) and the
dev server. Best on a day with sun in part of the country (Weather's symbols show where).

### SL-02 Sun between the clouds in 2D
1. Weather tab → **Sun** alone, a day with sun in part of Switzerland; the whole country in view,
   then zoom 11 over a sunny area.

**Expected:** a pale gold wash where the forecast has sun, with soft edges (no squares, no hard line at the edge of the
forecast's area), none where it's overcast. Partly cloudy areas are fainter than clear ones. The map stays readable
under the wash: the trails, routes, labels and points are drawn over it, and their colours don't change.

### SL-03 Above the fog
1. As SL-02, on a day with a sea of fog in the forecast (Fog's legend gives its top); zoom 11 over the edge of
   the fog in the Prealps or the Jura, with **Fog** on, then off.

**Expected:** the slopes and peaks above the fog top are lit, the ground under it isn't, the edge following the
terrain (up the valleys) like the fog's own edge. With Fog on, the fog covers the unlit ground and the lit peaks rise
out of it.

### SL-04 The hour and the sun's height
1. With Sun on, tap the hours from 08:00 to 16:00; then **▶**.

**Expected:** the sunny areas change with the hours, as the clouds' do. The light is
weaker in the early morning and the late afternoon.

### SL-05 3D
1. As SL-02, then **3D**, tilted over a sunny area in the Alps.

**Expected:** the light lies on the terrain, as in 2D: no rays, beams or glow in the sky. With Clouds on too, the lit
areas are where the clouds aren't.

### SL-06 The legend
1. Weather tab → **Sun** alone; then with Fog too; then pick a day past the forecast.

**Expected:** a gold swatch, "Sun, between the clouds and above the fog", with others just "Sun".
Past the forecast: "Sun: no forecast yet, until …" and nothing on the map.
