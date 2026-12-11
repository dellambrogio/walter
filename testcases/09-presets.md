# 09 Presets

Hiking and Winter hiking are built in; your own presets are copies of them, edited in the Presets dialog (dock → ☰ App menu →
**Presets**) and kept in this browser.

### MO-01 Presets list
1. Dock → ☰ → **Presets**.

**Expected:** a dialog "Presets": **Built in** lists Hiking (· in use) and Winter hiking, each with **Copy**; **Your presets**
says "None yet. Copy a preset to make your own…". Escape, × and a click outside close it.

### MO-02 Copy a preset
1. In Presets, **Copy** Hiking.
2. Back (‹), **Copy** Hiking again.

**Expected:** the editor opens on "Hiking copy" with Hiking's dock; the second is "Hiking copy 2". Both are listed
under **Your presets** with Edit, Copy and Delete, and in the preset switcher (bottom left) after Winter hiking: a copy of Hiking
with a sun on violet, a copy of Winter hiking a snowflake on violet.

### MO-03 Name
1. Edit a copy; clear its name; type `winter hiking`; then `Ticino walks`.

**Expected:** empty: "A name is needed"; `winter hiking`: "Another preset has this name" (case doesn't matter) (the name isn't saved); `Ticino
walks` (spaces and all) is saved, in the list and the switcher.

### MO-04 Folders
1. In the editor: **+ Add folder**, name it `Favourites`, click its icon and pick the heart (MO-13).
2. Move it with ↑ to just after Hiking Switzerland Mobility.
3. Delete the Getting there folder (✕ in its header).

**Expected:** the new folder is empty ("Empty, so not in the dock"), named and with a heart; ↑/↓ move it a place
at a time (disabled at the ends); Getting there's items go to **Not in this preset**. Hiking day and Base map have ↑/↓ but
no ✕ and no icon picker.

### MO-05 Items
1. Move **Webcams** to Favourites with its **Move to…** select; move it up/down inside Favourites.
2. ✕ **Car sharing**; in **Not in this preset** check its folder and **Add** it back.
3. Untick **Relief** in Base map; untick **Clone to My Hikes** in Actions.

**Expected:** each item is in one folder only; ✕ moves it to Not in this preset, where its **Add to** folder is the one
it has in Hiking (or the first folder when this preset has no such one). Snowshoe and Winter hiking are listed there
from the start.

### MO-06 Drag and drop (desktop)
1. Drag an item by its row onto another item, then onto another folder, then onto **Not in this preset**.
2. Drag a folder by its header (⠿) onto another folder, also onto one of its item rows.

**Expected:** a dashed or tinted highlight where it would land; items land before or after the row dropped on, at
the end of a folder, or off; folders take the place of the one dropped on. Nothing can be dropped into Hiking day
or Base map. The same moves as the buttons, saved at once.

### MO-07 Using a custom preset
1. Switch to the edited preset in the preset switcher.

**Expected:** the round button has the preset's icon and colour (MO-13); the dock shows its folders in its order, with their names and
icons (Favourites with a heart, a tip `Favourites: Webcams` when on); what it turned off isn't in the dock, on the
map or in the panels (no relief tile without Relief; no Clone in the stage panel's toolbar without it). The URL says
`preset=c-…`.

### MO-08 Editing the preset in use
1. With the custom preset in use and Lifts on the map, open Presets → Edit and ✕ **Lifts**.

**Expected:** the lifts leave the map and the dock at once (the URL's `ov=` loses `lifts`); no Save button.

### MO-09 Remembered
1. Reload the page.

**Expected:** the same preset in use, with its folders, names, icons and layers as left.

### MO-10 Delete a preset
1. With a custom preset in use: Presets → **Delete** on it, Cancel; then again, OK.

**Expected:** "Delete the preset “…”?"; OK removes it from the list and the switcher, and Walter is in Hiking, with
Hiking's layers.

### MO-11 A link to a custom preset elsewhere
1. Copy the URL of a custom preset; open it in a private window.

**Expected:** Walter opens in Hiking (that browser doesn't have the preset); the rest of the link (stage, map,
layers Hiking has) still works.

### MO-12 Phone
1. On a phone (or device preset at 360 × 740): Presets → Copy Hiking → edit.

**Expected:** the dialog scrolls and nothing is wider than the screen; each item's name has its own line, with
its ↑ ↓ Move to… ✕ below it, big enough to tap; every move works with the buttons alone (no drag handles shown).

### MO-13 Icon gallery
1. Edit a custom preset; click the icon left of its name.
2. Pick teal, then type `mount` in the search and pick the snowy mountain.
3. Click a folder's icon (not Hiking day or Base map); pick the amber signpost; open it again, pick red.
4. Open a gallery and press Escape; press Escape again.
5. Reload.

**Expected:** the gallery opens under what it's for: 11 colours, a search box and about 90 icons in the chosen
colour (the one in use outlined); a folder's also starts with the dock's own icons (SchweizMobil, trails, My Hikes,
Services, Places). Picking an icon closes it; a new colour recolours the icon in use at once. The preset's icon and
colour show in the list, in the switcher (the round button in the preset's colour) and the folder's in the dock.
The first Escape closes only the gallery, the second the dialog. All as left after the reload.

### MO-14 A colour on a dock icon (regression)
**Needs:** the custom preset in use, its Places folder still with the dock's own icon.
1. Edit the preset; open the gallery of Places; click green.
2. Pick the Places icon in the gallery's top row.

**Expected:** at once, in the editor and in the dock, Places becomes a map pin on green (the dock's own icons
have their own colours, so a colour turns them into their nearest glyph: Services a grid, My Hikes a route,
SchweizMobil footprints, Hiking trails a signpost); the gallery stays open with the pin marked. Step 2 brings the
original Places icon back. Not: the colour marked but the icon unchanged, nor the icon grey (a folder with
nothing on is only faded, its colour still showing).

### MO-15 Winter hiking's base map
**Needs:** a private window (no layers kept for any preset yet).
1. Switch to **Winter hiking** with the preset switcher (bottom left).
2. Pick **Grey** in the base map stack, switch to Hiking, then back to Winter hiking.
3. In Presets, **Copy** Winter hiking and switch to the copy.

**Expected:** step 1 shows swisstopo's winter vector map (snow-white mountains, sharp labels and peak icons over the
snowshoe and winter trails; the base map stack says "Winter"), Hiking is still on Light;
step 2 keeps Grey for Winter hiking and Light for Hiking; step 3 starts the copy on the winter map. A link with
`preset=winter&base=…` opens on the link's base map.

### MO-16 The other sports
1. In the preset switcher, pick **Cycling**, then **Cross-country skiing**.
2. Hover a ski trail; switch back to Hiking.

**Expected:** each has its own round icon and colour; the first time, its routes are on: in Cycling
SchweizMobil's cycling routes, its folder Routes also holding the mountain bike and skating routes
(geo.admin.ch tiles, © FEDRO / SchweizMobil); in Cross-country skiing the ski trails (blue) in its folder Ski trails, on the winter map, and no sledge runs (no
built-in preset has them); a line of a listed trail has no tip (a click opens its panel), one in no listed trail a
tip with the name and grading ("classic and skating, easy"). Their dock: the sport's folder, Terrain, Weather & views, Getting there, Places, Accommodation; no
hikes are listed. Back in Hiking its own layers and levels are as left. A link with `preset=xcski` opens there;
one with `preset=mtb` or `preset=skating` (from before the merge) opens Cycling, `preset=sledging` Cross-country skiing.

### MO-17 A custom preset from before the categories (migration 0.2.0)
**Needs:** a browser that ran 0.1.0 with a custom preset copied from Hiking: in DevTools, set `walter.version` to
`0.1.0`, remove `walter.presets`, and give `walter.modes` (0.1.0's key) a preset with a `services` folder (weather,
lifts, huts) and a folder of your own.
1. Reload.

**Expected:** the preset keeps its name, icon and everything it had on, but its folders are the categories' (Weather
& views, Getting there, Accommodation…, in the built-in order), its own folder and the Services folder gone (0.2.0);
it is now under `walter.presets` and `walter.modes` is gone (0.6.0). `walter.version` and About say the current
version; a second reload changes nothing.

### MO-18 No hike filters where no hikes are listed (regression)
1. Switch to Cycling; open the results (☰ Walter).
2. Switch back to Hiking.
3. Make a custom preset with no hike levels but My Hikes on.

**Expected:** in Cycling (and the other sports) no filter chips under the search; the list says the preset lists no
hikes (no sort, no "0 of … hikes"). In Hiking the chips and list are back as left. The custom preset keeps the chips
(they filter My Hikes). Not: Length, Time… chips over an empty list.
