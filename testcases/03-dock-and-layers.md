# 03 Dock and layers

### DL-01 Names on hover, dots when on
1. Hover each dock icon (desktop).

**Expected:** a tip with its name, which follows the state (`Hiking day: Saturday 5 December`, `Base map: Light
+ relief`, `Services: Webcams, Lifts`); groups with something on carry a dot, groups with nothing on are faded
(in their own colours, not grey).

### DL-02 Popovers open and close
1. Click the base map icon, then click on the map.
2. Click it again and press Escape.
3. Open a stage, open a dock popover, press Escape.

**Expected:** the popover closes on an outside click and on Escape; in step 3 Escape closes only the popover,
not the stage panel.

### DL-03 Hiking day
1. Click the calendar icon.
2. Pick a day marked as having a forecast.

**Expected:** the calendar closes; the icon shows the day; the weather chips are enabled; the weather layer,
forecasts and plans use that day; the URL carries it.

### DL-04 Base map and relief
1. Pick each of Light, National, Winter, Grey, Aerial.
2. Toggle **Relief**.

**Expected:** the map changes with each; only one base map is checked; relief shades the terrain on top; the
choice survives a reload. Winter is a vector map like Light: labels and icons stay sharp when zooming, the trails go
under its labels, and nothing of Light shows through it (nor of Winter under Aerial, which keeps Light's labels).

### DL-05 Hiking Switzerland Mobility levels
1. Untick **Regional** in the hikes popover.
2. Tick **Snowshoe** and **Winter**.

**Expected:** regional stages leave the map and the results; snowshoe (violet) and winter (violet, dashed)
trails appear; both are off by default.

### DL-06 Hiking trails group
1. Toggle **Trails**, **Closures & detours**, **Slopes over 30°**, **Wildlife areas** one by one (zoom in to
   a mountain area).

**Expected:** each draws its layer from geo.admin.ch; the signpost icon's tip lists those on.

### DL-07 Services group
1. Toggle **Weather**, **Fog**, **Public transport**, **Lifts**, **Car sharing**, **Webcams**, **SAC huts**.

**Expected:** each layer appears the first time it's switched on (loaded then, not with the page); the weather
layer shows the hiking day's forecast, or today's without one; Fog is tested in 11-fog.md.

### DL-08 Places group
1. Toggle **Mountain huts**, **Drinking water**, **Viewpoints**, **Picnic & fire**, **Shelters**.

**Expected:** each kind shows its own icon on the map, loaded when first switched on.

### DL-09 Switching a layer off closes its panel
1. Open a webcam's panel (04), then switch **Webcams** off.
2. Same for a place kind and for **Closures & detours**.

**Expected:** the panel closes with its layer.

### DL-10 Layers remembered
1. Change the base map and switch on two overlays.
2. Reload the page without a hash (open the site's plain URL).

**Expected:** the same choice comes back from the browser; a link with `base=` wins over it.

### DL-11 Resize the dock (desktop)
1. Drag the separator before the ☰ icon up, then down.
2. Focus it with Tab and press the arrow keys.
3. Double click it.
4. Reload.

**Expected:** the icons grow and shrink between 24 and 64 px; arrows step 2 px; a double click goes back to the
usual size; the size is remembered. On a touch screen the separator doesn't resize.

### DL-12 My Hikes group
1. Open the My Hikes popover.

**Expected:** **Draw new hike** and **Show my hikes**; while drawing the first reads **Stop drawing** and the
icon's tip `My Hikes: drawing`. Details in 05.

### DL-13 App menu
1. Click the ☰ icon at the end of the dock.
2. Click **Settings**, close; open ☰ again and click **About**; then ☰ → **Modes**.

**Expected:** ☰ opens a popover titled "App menu" with three tiles, Modes, Settings and About; each closes the
popover. Settings opens (06); About shows the developers, the data providers and the credits of the layers on
now; Modes opens the Modes dialog (09).

### DL-14 My Hikes folder in Summer and Winter (regression: custom modes, faded while off)
1. In Summer, look at the My Hikes icon with **Show my hikes** off; start drawing a hike; stop; turn Show my
   hikes on.
2. Switch to Winter; look at the My Hikes icon with Show my hikes off, then on.

**Expected:** with Show my hikes off (and not drawing) the My Hikes icon is faded like any folder with nothing on;
while drawing it is full colour with the dot (tip `My Hikes: drawing`); with Show my hikes on, full colour with the
dot. The rest of the dock is as before: Summer's seven folders, Winter's Snow trails and
Terrain.
