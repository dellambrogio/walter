# 07 Links and navigation

### LN-01 The URL follows the page
1. Open a stage, set a Length filter, pan the map, switch on Lifts, switch to 3D.

**Expected:** the hash reads like `#stage=1.03&km=10-15&map=11.2/46.6/8.1&base=light&ov=lifts&3d=1`
(readable commas and slashes); bearing and pitch appear in `map=` only when turned or tilted.

### LN-02 Reload keeps everything
1. After LN-01, reload.

**Expected:** the same stage, filters, view (not flown to the stage), layers and 3D.

### LN-03 A route link
1. Open `#route=1`.
2. Open `#route=1&stage=1.05`.
3. Open `#route=99999`.

**Expected:** 1: the route's first stage opens, the whole route in view; 2: stage 5 opens instead; 3: no route,
no error.

### LN-04 A bad map view
1. Open `#map=abc` and `#map=30/100/200`.

**Expected:** ignored: the default view.

### LN-05 Back closes the panel
1. Open the site, open a stage.
2. Press the browser's Back.
3. Open a stage, close it with **×**, press Back.

**Expected:** 2: the panel closes and you stay on Walter; 3: Back leaves to the previous page (no stale entry).
Filters changed while the panel was open are kept after Back.

### LN-06 Escape
1. Open a stage, press Escape.

**Expected:** the panel closes.

### LN-07 Map controls
**Needs:** for Map view and the compass, a touch screen (or its emulation); on a computer the dock has no Map view: use the buttons bottom right (3D, North up, Zoom in, Zoom out) for the same steps.

1. Open a stage. Click **Map view** (four arrows, the dock's last icon); in its popover click **Zoom in** twice, then **Zoom out**.
2. Press Escape. From the menu, switch **3D terrain** off, then on.
3. Turn the map (right-drag or Ctrl+drag), click the compass (on a computer the needle in the buttons bottom right); turn it again, then **North up** in the popover.

**Expected:** the popover opens above its icon and stays open while zooming; Escape closes it alone, the
stage still open; each switch closes it. Zoom steps; 3D tilts the terrain; on a computer 3D, North up and the zoom are always bottom right too; elsewhere the compass shows only while the map is turned,
and it and North up (which closes the popover too) turn the map back north and flat. No scale bar on the map: the
legend (handle on the right edge) shows it under **Scale**, following the zoom.

### LN-08 The Transport filter in a link (regression)
**Needs:** a local build with the personal bundle (travel times) and a start station.
1. Set **Transport** to ≤ 1 h 30; copy the URL and open it in a new tab.

**Expected:** the hash has `pt=0-1.5` beside `ov=…` (the layers), and the new tab opens with the same Transport
filter. It must not be lost: it was `ov=` too, and the layers overwrote it.

### LN-09 Close a route opened from a link (regression)
**Needs:** a link to a stage, e.g. `…/#stage=2.09&route=2`, opened in a new tab (also on a phone, and from
the home screen icon).
1. Close the route panel with **×**.
2. Open the link again, then press Back (the phone's back gesture or button).

**Expected:** the panel closes and stays closed, without the page reloading; the address no longer has the stage.
Back closes the panel the same way, and a second Back leaves the site.

### LN-10 The hikes and webcams show after a failed download (regression)
**Needs:** Hiking, Weather → Webcams on; the browser's developer tools (Network, request blocking).
1. Block `*stages.pmtiles*` and `*webcams.geojson*`, reload, and unblock both within about 3 seconds.
2. Move the map around and zoom in.

**Expected:** the hikes and the webcams (hundreds, not only MeteoSwiss's few) show within some seconds, without
another reload, and stay as the map moves. They were missing until a reload, above all after a deploy: one failed
answer was never asked again, and each deploy gives the hikes' file a new ETag, which the map took for an error.
