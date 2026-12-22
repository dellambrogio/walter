# 09 Activities

Hiking and Winter hiking are built in; your own activities are copies of them, edited in the Activities dialog (the activity switch →
**Edit activities…**) and kept in this browser.

### MO-01 Activities list
1. The activity switch (the dock's first icon) → **Edit activities…**.

**Expected:** a dialog "Activities": **Built in** lists Hiking (· in use) and Winter hiking, each with **Copy**; **Your activities**
says "None yet. Copy an activity to make your own…". Escape, × and a click outside close it.

### MO-02 Copy an activity
1. In Activities, **Copy** Hiking.
2. Back (‹), **Copy** Hiking again.

**Expected:** the editor opens on "Hiking copy" with Hiking's folders; the second is "Hiking copy 2". Both are listed
under **Your activities** with Edit, Copy and Delete, and in the activity switcher (the dock's first icon) after Winter hiking: a copy of Hiking
with a sun on violet, a copy of Winter hiking a snowflake on violet.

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
Hiking day and Base map have ↑/↓ but no ✕. The list's heading reads "Layers drawer, top to bottom".

### MO-05 Items
1. Move **Webcams** to Favourites with its **Move to…** select; move it up/down inside Favourites.
2. ✕ **Car sharing**; in **Not in this activity** check its folder and **Add** it back.
3. Untick **Relief** in Base map; untick **The stage’s photos** in Actions.

**Expected:** each item is in one folder only; ✕ moves it to Not in this activity, where its **Add to** folder is the one
it has in Hiking (or the first folder when this activity has no such one). Snowshoe and Winter hiking are listed there
from the start.

### MO-06 Drag and drop (desktop)
1. Drag an item by its row onto another item, then onto another folder, then onto **Not in this activity**.
2. Drag a folder by its header (⠿) onto another folder, also onto one of its item rows.

**Expected:** a dashed or tinted highlight where it would land; items land before or after the row dropped on, at
the end of a folder, or off; folders take the place of the one dropped on. Nothing can be dropped into Hiking day
or Base map. The same moves as the buttons, saved at once.

### MO-07 Using a custom activity
1. Switch to the edited activity in the activity switcher.

**Expected:** the dock's first icon has the activity's glyph and colour (MO-13); **Layers** shows its folders as sections in
its order, with their names (Favourites, `Favourites · 1` with Webcams on); what it turned off isn't in Layers, on the
map or in the panels (no relief tile without Relief; no photos in the stage panel without them). The URL says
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

**Expected:** the gallery opens under what it's for: 11 colours, a search box and about 90 icons in the chosen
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
2. Pick **Grey** in the base map stack, switch to Hiking, then back to Winter hiking.
3. In Activities, **Copy** Winter hiking and switch to the copy.

**Expected:** step 1 shows swisstopo's winter vector map (snow-white mountains, sharp labels and peak icons over the
snowshoe and winter trails; the base map stack says "Winter"), Hiking started on Aerial;
step 2 keeps Grey for Winter hiking and Aerial for Hiking; step 3 starts the copy on the winter map. A link with
`activity=winter-hiking&base=…` opens on the link's base map.

### MO-16 The other sports
1. In the activity switcher, pick **Cycling**, then **Cross-country skiing**.
2. Hover a ski trail; switch back to Hiking.

**Expected:** each has its own round icon and colour; the first time, its routes are on: in Cycling
SchweizMobil's cycling and mountain bike routes, on Aerial, its folder Routes also holding the skating routes
(geo.admin.ch tiles, © FEDRO / SchweizMobil), and Fog in its Weather folder, off; in Cross-country skiing the ski
trails (turquoise) in its folder Ski trails, on the winter map, and no sledge runs (no
built-in activity has them); a line of a listed trail has no tip (a click opens its panel), one in no listed trail a
tip with the name and grading ("classic and skating, easy"). Their Layers: the sport's section, Terrain, Weather, Getting there, Places, Accommodation; no
hikes are listed. Back in Hiking its own layers and levels are as left. A link with `activity=xcski` opens there;
one with `activity=mtb` or `activity=skating` (from before the merge) opens Cycling, `activity=sledging` Cross-country skiing.

### MO-17 A custom activity from before the categories (migration 0.2.0)
**Needs:** a browser that ran 0.1.0 with a custom activity copied from Hiking: in DevTools, set `walter.version` to
`0.1.0`, remove `walter.activities`, and give `walter.modes` (0.1.0's key) an activity with a `services` folder (weather,
lifts, huts) and a folder of your own.
1. Reload.

**Expected:** the activity keeps its name, icon and everything it had on, but its folders are the categories' (Weather
& views, Getting there, Accommodation…, in the built-in order), its own folder and the Services folder gone (0.2.0);
it is now under `walter.activities` and `walter.modes` is gone (0.6.0, then 0.8.0). `walter.version` and About say the current
version; a second reload changes nothing.

### MO-18 No hike filters where no hikes are listed (regression)
1. Switch to Cycling; open the results (the lens at the end of the search box).
2. Switch back to Hiking.
3. Make a custom activity with no hike levels but My Hikes on.

**Expected:** in Cycling (and the other sports) no filter chips under the search; the list says the activity lists no
hikes (no sort, no "0 of … hikes"). In Hiking the chips and list are back as left. The custom activity keeps the chips
(they filter My Hikes). Not: Length, Time… chips over an empty list.

### MO-19 Presets from before activities, the old ids, and old links (migration 0.8.0)
**Needs:** a browser that ran 0.7.x with a custom preset in use: in DevTools, set `walter.version` to `0.7.14`, move
`walter.activities` to `walter.presets` and `walter.activity` to `walter.preset` (the custom one's id), give the
custom one some layers of its own (`walter.layers.<its id>`), and Hiking some under `walter.layers` (0.7's key for
Hiking's: e.g. the aerial base map).
1. Reload.
2. Open a link with `preset=winter`, then one with `mode=winter`.
3. Switch to Cycling and look at the address.

**Expected:** after the reload the custom activity is in use, with its name, icon, folders and layers; it is listed
under **Your activities**; `walter.activity` and `walter.activities` hold them and `walter.preset` and
`walter.presets` are gone; Hiking's layers are under `walter.layers.hiking` (switch to Hiking: the aerial map).
Both old links open Winter hiking, and the address then says `activity=winter-hiking`; `activity=summer` opens Hiking
(`activity=hiking`). The address now says `activity=cycling`, never `preset=`. The switch, the Activities dialog, Settings and the layers say activity, nowhere preset.
