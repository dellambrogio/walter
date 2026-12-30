# 09 Activities

Hiking and Winter hiking are built in; your own activities are copies of them, edited in the Activities dialog (the activity switch →
**Edit activities…**) and kept in this browser.

### MO-01 Activities list
1. The activity switch (the dock's first icon) → **Edit activities…**.

**Expected:** a dialog "Activities": **Built in** lists Hiking, Winter hiking, Cycling and Cross-country skiing, each with
**Copy**, the one in use marked "· in use" (on a fresh profile Winter hiking from December to February, else Hiking); **Your activities**
says "None yet. Copy an activity to make your own…". Escape, × and a click outside close it (a real mouse press:
a scripted `.click()` on the backdrop does nothing).

### MO-02 Copy an activity
1. In Activities, **Copy** Hiking.
2. Back (‹), **Copy** Hiking again.

**Expected:** the editor opens on "Hiking copy" with Hiking's folders; the second is "Hiking copy 2". Both are listed
under **Your activities** with Edit, Copy and Delete, and in the activity switcher (the dock's first icon) after Winter hiking: a copy of Hiking
with a boot on violet, a copy of Winter hiking snowshoes on violet.

### MO-03 Name
1. Edit a copy; clear its name; type `winter hiking`; then `Ticino walks`.

**Expected:** empty: "A name is needed"; `winter hiking`: "Another activity has this name" (case doesn't matter) (the name isn't saved); `Ticino
walks` (spaces and all) is saved, in the list and the switcher.

### MO-04 Folders
1. In the editor: **+ Add folder**, name it `Favourites`.
2. Move it with ↑ to just after Hiking Switzerland Mobility.
3. Delete the Getting there folder (✕ in its header).

**Expected:** the new folder is empty ("Empty, so not in the layers"), named, with no icon to pick (folders have
none); ↑/↓ move it a place at a time (disabled at the ends); Getting there's items go to **Not in this activity**.
Hiking day and Base Maps have ↑/↓ but no ✕. The list's heading reads "Layers drawer, top to bottom".

### MO-05 Items
1. Move **Webcams** to Favourites with its **Move to…** select; move it up/down inside Favourites.
2. ✕ **Car sharing**; in **Not in this activity** check its folder and **Add** it back.
3. Untick **The stage’s photos** in Actions.

**Expected:** each item is in one folder only; ✕ moves it to Not in this activity, where its **Add to** folder is the one
it has in Hiking (or the first folder when this activity has no such one). Snowshoe and Winter hiking are listed there
from the start.

### MO-06 Drag and drop (desktop)
1. Drag an item by its row onto another item, then onto another folder, then onto **Not in this activity**.
2. Drag a folder by its header (⠿) onto another folder, also onto one of its item rows.

**Expected:** a dashed or tinted highlight where it would land; items land before or after the row dropped on, at
the end of a folder, or off; folders take the place of the one dropped on. Nothing can be dropped into Hiking day
or Base Maps. The same moves as the buttons, saved at once.

### MO-07 Using a custom activity
1. Switch to the edited activity in the activity switcher.

**Expected:** the dock's first icon has the activity's glyph and colour (MO-13); **Layers** shows its folders as sections in
its order, with their names (Favourites, `Favourites · 1` with Webcams on); what it turned off isn't in Layers, on the
map or in the panels (no photos in the stage panel without them). The URL says
`activity=c-…`.

### MO-08 Editing the activity in use
1. With the custom activity in use and Lifts on the map, open Activities → Edit and ✕ **Lifts**.

**Expected:** the lifts leave the map and Layers at once (the URL's `ov=` loses `lifts`); no Save button.

### MO-09 Remembered
1. Reload the page.

**Expected:** the same activity in use, with its folders, names, icons and layers as left.

### MO-10 Delete an activity
1. With a custom activity in use: Activities → **Delete** on it, Cancel; then again, OK.

**Expected:** "Delete the activity “…”?"; OK removes it from the list and the switcher, and Walter is in Hiking, with
Hiking's layers.

### MO-11 A link to a custom activity elsewhere
1. Copy the URL of a custom activity; open it in a private window.

**Expected:** Walter opens in the season's activity, Winter hiking from December to February and Hiking the rest of
the year (that browser doesn't have the activity); the rest of the link (stage, map, layers that activity has) still works.

### MO-12 Phone
1. On a phone (or device activity at 360 × 740): Activities → Copy Hiking → edit.

**Expected:** the dialog scrolls and nothing is wider than the screen; each item's name has its own line, with
its ↑ ↓ Move to… ✕ below it, big enough to tap; every move works with the buttons alone (no drag handles shown).

### MO-13 Icon gallery
1. Edit a custom activity; click the icon left of its name.
2. Pick teal, then type `mount` in the search and pick the snowy mountain.
3. Open the gallery and press Escape; press Escape again.
4. Reload.

**Expected:** the gallery opens under what it's for: 12 colours, a search box and about 90 icons in the chosen
colour (the one in use outlined). Picking an icon closes it; a new colour recolours the icon in use at once. The activity's icon and
colour show in the list and in the switcher (the dock's first icon in the activity's colour). No folder has an icon to pick.
The first Escape closes only the gallery, the second the dialog. All as left after the reload.

### MO-14 An activity made with folder icons still loads (regression)
**Needs:** a custom activity made before folders lost their icons (one with a folder icon picked, e.g. a heart), or
`walter.activities` edited to give a folder `"icon": "heart:pink"`.
1. Reload and switch to that activity; open **Layers** and the Activities editor.

**Expected:** the activity loads with its folders, names and layers; Layers shows the folder by its name (no icon); the
editor shows no icon for it and nothing breaks.

### MO-15 Winter hiking's and Hiking's base maps
**Needs:** a private window (no layers kept for any activity yet).
1. Open Walter on Hiking, then switch to **Winter hiking** with the activity switcher (the dock's first icon).
2. Pick **Winter Base Map** in the base map stack, switch to Hiking, then back to Winter hiking.
3. In Activities, **Copy** Winter hiking and switch to the copy.

**Expected:** step 1 shows swisstopo's light vector map (sharp labels and peak icons over the
snowshoe and winter trails; the base map is Light Base Map), Hiking started on Imagery Base Map;
step 2 keeps Winter Base Map for Winter hiking and Imagery Base Map for Hiking; step 3 starts the copy on the light map. A link with
`activity=winter-hiking&base=…` opens on the link's base map.

### MO-16 The other sports
1. In the activity switcher, pick **Cycling**, then **Cross-country skiing**.
2. Hover a ski trail; switch back to Hiking.

**Expected:** each has its own round icon and colour; the first time, its routes are on: in Cycling
SchweizMobil's cycling and mountain bike routes, on Imagery Base Map, its folder Routes also holding the skating routes
(blue, orange-brown and violet lines, dashed where not paved; © FEDRO / SchweizMobil), and Fog in its Weather folder, off; in Cross-country skiing the ski
trails (turquoise) in its folder Ski trails, on the light map, and no sledge runs (no
built-in activity has them); a line of a listed trail has no tip (a click opens its panel), one in no listed trail a
tip with the name and grading ("classic and skating, easy"). Their Layers: the sport's section, Hiking trails, Weather, Getting there, Places, Accommodation; no
hikes are listed. Back in Hiking its own layers and levels are as left. A link with `activity=xcski` opens there;
one with `activity=mtb` or `activity=skating` (from before the merge) opens Cycling, `activity=sledging` Cross-country skiing.

### MO-17 A fresh start from before 0.8.0 (migration 0.8.0)
**Needs:** a hike saved in My Hikes, a favourite, a start station and a custom activity; then in DevTools set
`walter.version` to `0.7.14`.
1. Reload.
2. Close the Welcome and reload again.

**Expected:** Walter starts as on a first visit: the Welcome shows, and the custom activity, the favourite, the start
station and each activity's layers are gone (the defaults are back). The hike is still in My Hikes. `walter.version`
and About say the current version. The second reload changes nothing, and the Welcome doesn't come back.

### MO-18 No hike filters where no hikes are listed (regression)
1. Switch to Cycling; open the results (the lens at the end of the search box).
2. Switch back to Hiking.
3. Make a custom activity with no hike levels but My Hikes on.

**Expected:** in Cycling (and the other sports) no filter chip by the search; the list says the activity lists no
hikes (no sort, no "0 of … hikes"). In Hiking the filters and list are back as left. The custom activity keeps the filter chip
(they filter My Hikes). Not: a filter chip over an empty list.

### MO-19 Old links, from before activities
1. Open a link with `preset=winter`, then one with `mode=winter`, then one with `activity=summer`.
2. Switch to Cycling and look at the address.

**Expected:** the first two open Winter hiking, and the address then says `activity=winter-hiking`; the third opens
Hiking (`activity=hiking`). After the switch the address says `activity=cycling`, never `preset=`. The switch, the
Activities dialog, Settings and the layers say activity, nowhere preset.

### MO-20 Hikes after an activity without any (regression)
1. In Cross-country skiing, reload the page, then switch to **Hiking**.
2. Go back to Cross-country skiing, reload, then switch to **Winter hiking**. Do the same from **Cycling** to **Hiking**.
3. In Hiking, switch **Regional** off in Layers, go to Cross-country skiing and back, without a reload.

**Expected:** in steps 1 and 2 all the activity's hikes are in the results and on the map (`976 of 976 hikes` in Hiking), never
`0 of …`; in step 3 Regional is still off.

### MO-21 Switching activity closes the route open
1. In Hiking open a stage (e.g. `#stage=1.11&activity=hiking`), then switch to **Winter hiking**. Do the same with **Whole route** pressed.
2. In Cross-country skiing open a ski trail, then switch to **Hiking**. In Hiking open one of My Hikes, then switch.
3. In Hiking, **+ New hike**, click two points, then switch.

**Expected:** 1 and 2: the panel, its mini dock and the route picked on the map go, the address has no `stage=`, `route=` or `trail=`, and the
map stays where it is. 3: the hike being drawn is still there, with its points.

### MO-22 The hiking trails in every activity (regression)
**Needs:** a fresh browser (or Settings → Reset).

1. Open `#activity=winter-hiking&map=13/46.62/7.95`, then switch to **Hiking**, **Cycling** and **Cross-country skiing**.
2. In Hiking switch **Hiking trails** off in Layers, go to Winter hiking and back.

**Expected:** 1: the hiking trails are on the map in each, and on in Layers under Hiking trails. 2: they are still off in
Hiking, and on in Winter hiking.

### MO-23 A cycling, mountain bike or skating route's details
1. Open `#activity=cycling&map=13/46.32/7.98` (Brig) and click a blue line; on a phone, tap it.
2. Click a stretch several routes share (e.g. along the lake at Vevey, `map=13/46.46/6.84`), then one under **Also on this road**.
3. Reload the page. Click the map beside the lines.
4. Click an orange-brown line. Switch on **Skating routes** and click a violet line (e.g. `map=12/46.55/9.90`, the Engadin).
5. With a route open, switch its layer off in Layers.
6. Open `#activity=cycling&ride=mtb.779` and point along the profile.
7. Open `#activity=cycling&ride=cycling.6`, pick stage 2 in the list, then **Stage 3 →**, then **Whole route**. Reload on a stage.
8. Close it and click the route's line near Splügen (`map=12/46.55/9.32`).
9. Switch **Animate map** on (Layers) and open `ride=cycling.6.2`, `ride=mtb.1.1` and `ride=skating.77`, flat and in 3D, from zoom 12 in, then out to 11.
10. On `ride=cycling.6.2`, press **Flyover** below the panel, reload while it plays, then press Escape. Open **Whole route**.
11. With a start station set, on `ride=cycling.6.2` pull down **Weather** and pick another day; in **Plan** pick another connection there. Open **Whole route**.

**Expected:** 1: no tip, also when pointing at it (the hand shows); the route, or the stage clicked if it has several, is outlined, dark on white, and its panel opens
(on a phone its card): "Cycling route", number and name, from → to, Length, Time (with ~: an estimate), Ascent, Descent,
SchweizMobil ↗. 2: the others there are listed; the one clicked takes the panel and the outline. 3: the same route is open
again; the click closes it. 4: "Mountain bike route", with its technique too; "77 Engadin Skate", "Skating route". 5: the panel and the outline go.
6: the spot moves along the route on the map. Below the profile, Surface: a bar on the same scale, paler where rougher, then the km and share of
Paved, Unpaved and Single trail, and the km By bus, train or lift, where the profile is dashed too.
Then Traffic: a bar, blue for little traffic to red for busy, grey beside a road, the km and share of each kind (Small roads and paths, Quiet, Moderate, Busy…; pointed at, what it
means) and the busiest road's vehicles a day.
7: the whole route has "Stages 7" in place of a time, and lists them; each stage opens with its own facts, profile, surface, traffic and
closures, only it outlined, the map going to it; reloaded, the same stage is open. 8: the stage at the click opens, not the whole route.
9: a cyclist in blue, a mountain biker in orange-brown and a skater in violet go along the outlined line, from its start, facing the way they go, not where it's
by train or lift; the bikes turn with the road like the trains (from above on the flat map, standing on the road in 3D), the skater always stands; further out than 12, a dot in the route's colour. Switched off, or with the route closed, they're gone.
10: the stage is flown along in 3D, "Graubünden-Route: Thusis → Bergün" top left, the clock from 09:00 to about 12:45 (without a start station; with one, the Plan's times); reloaded, it opens again; Escape goes
back to the stage's panel. The whole route has no Flyover.
11: the day picked is the hiking day, in the Plan too; the Plan has the trains there and back around "Cycling Thusis → Bergün" with its weather, and the connections' line is on the map. The whole route has neither.

### MO-24 Closures on the cycling, mountain bike and skating routes
Needs the internet (geo.admin.ch); the closures change, so the places may differ.
1. Open `#activity=cycling&ride=cycling.5` with a day picked; on a phone look at the card first, then pull it up.
2. Click one of the closures listed, then **Show … more** if it's there.
3. Close the route and open `#activity=cycling&map=9/46.36/7.06`; zoom to a yellow line away from the blue and orange-brown ones and click it.
4. Open the Legend, then switch off **Route closures** in Layers.
5. In Hiking, switch on **Closures & detours** and click a closed trail.

**Expected:** 1: under the facts, the day and how many closures and detours are on the way (on the card too), or "no closures found". The
first three are listed, those without a detour first, with why and until when. 2: what the canton says unfolds; the others show. 3: closed
stretches are red, detours yellow, over the routes; the click opens "Detour" or "Route closed" with where, why and how long. 4: the legend has
Route closures & detours; switched off, the lines and the open closure go. 5: as before: "Trail closed", hiking trails' closures only.
