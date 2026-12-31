# 07 Links and navigation

### LN-01 The URL follows the page
1. Open a hike, set a Length filter, pan the map, switch on Lifts (Layers → More layers), switch to 3D.

**Expected:** the hash reads like `#stage=1.03&km=10-15&map=11.2/46.6/8.1&base=light&ov=trails,lifts&3d=1`
(readable commas and slashes); bearing and pitch appear in `map=` only when turned or tilted.

### LN-02 Reload keeps everything
1. After LN-01, reload.

**Expected:** the same hike, filters, view (not flown to the hike), layers and 3D.

### LN-03 A route link
1. Open `#activity=hiking&route=1`.
2. Open `#activity=hiking&route=1&stage=1.05`.
3. Open `#activity=hiking&route=99999`.

**Expected:** 1: the route's first stage opens, the whole route in view; 2: stage 5 opens instead; 3: no route,
no error.

### LN-04 A bad map view
1. Open `#map=abc` and `#map=30/100/200`.

**Expected:** ignored: all of Switzerland.

### LN-05 Back closes the hike
1. Open the site, open a hike.
2. Press the browser's Back.
3. Open a hike, close it with **×** (on a phone its handle), press Back.

**Expected:** 2: the hike closes and you stay on Walter; 3: Back leaves to the previous page (no stale entry).
Filters changed while the hike was open are kept after Back.

### LN-07 The map's buttons
1. Open a hike. In a wide window click **+** twice, then **−**, at the bottom right.
2. Click **3D** at the top right, then again.
3. Turn the map (right-drag or Ctrl+drag, two fingers on a touch screen), then click **N ↑** (North up).
4. Turn it back north by hand, or reload without a turned map.

**Expected:** the hike stays open throughout. At the top right are **Conditions**, **Layers** and **3D**, in this order. 2: the mountains, 3D in the accent colour while on; then flat again. 3: N ↑ is there, before the others, only while the map
is turned; it turns it back north. 4: no such button. A phone has no + and −. The scale is in the Legend (DL-43).

### LN-08 A filter in a link beside the layers (regression)
**Needs:** a start station.
1. Set **Distance from <station>** to ≤ 30 km; copy the URL and open it in a new tab.

**Expected:** the hash has `st=0-30` beside `ov=…` (the layers), and the new tab opens with the same filter. It must not
be lost: a filter was `ov=` too, and the layers overwrote it.

### LN-09 Close a hike opened from a link (regression)
**Needs:** a link to a hike, e.g. `…/#stage=2.09&route=2`, opened in a new tab (also on a phone, and from
the home screen icon).
1. Close the hike with **×** (on a phone its handle).
2. Open the link again, then press Back (the phone's back gesture or button).

**Expected:** it closes and stays closed, without the page reloading; the address no longer has the stage.
Back closes it the same way, and a second Back leaves the site.

### LN-10 The hikes and webcams show after a failed download (regression)
**Needs:** Hiking, Layers → Webcams on; the browser's developer tools (Network, request blocking).
1. Block `*stages.pmtiles*` and `*webcams.geojson*`, reload, and unblock both within about 3 seconds.
2. Move the map around and zoom in.

**Expected:** the hikes and the webcams (hundreds, not only MeteoSwiss's few) show within some seconds, without
another reload, and stay as the map moves. They were missing until a reload, above all after a deploy: one failed
answer was never asked again, and each deploy gives the hikes' file a new ETag, which the map took for an error.

### LN-11 An old link with weather filters (regression)
Regression: a link from before 1.0 with a weather, fog or snow filter showed all hikes without saying why.
1. Open `…/#activity=hiking&km=5-15&fog=1&snow=20-150&wx=dry&ov=trails,water` in a new tab.

**Expected:** a notification says that the link's weather filters are no longer there and that Plan suggests hikes for the day's weather; the hikes are those of 5 to 15 km; Drinking water is on, on the usual base map; the address has no `fog=`, `snow=` or `wx=`.
