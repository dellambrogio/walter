# 09 Modes

Summer and Winter are built in; your own modes are copies of them, edited in the Modes dialog (dock → ☰ App menu →
**Modes**) and kept in this browser.

### MO-01 Modes list
1. Dock → ☰ → **Modes**.

**Expected:** a dialog "Modes": **Built in** lists Summer (· in use) and Winter, each with **Copy**; **Your modes**
says "None yet. Copy a mode to make your own…". Escape, × and a click outside close it.

### MO-02 Copy a mode
1. In Modes, **Copy** Summer.
2. Back (‹), **Copy** Summer again.

**Expected:** the editor opens on "Summer copy" with Summer's dock; the second is "Summer copy 2". Both are listed
under **Your modes** with Edit, Copy and Delete, and in the mode switcher (bottom left) after Winter: a copy of Summer
with a sun on violet, a copy of Winter a snowflake on violet.

### MO-03 Name
1. Edit a copy; clear its name; type `winter`; then `Ticino walks`.

**Expected:** empty: "A name is needed"; `winter`: "Another mode has this name" (the name isn't saved); `Ticino
walks` (spaces and all) is saved, in the list and the switcher.

### MO-04 Folders
1. In the editor: **+ Add folder**, name it `Favourites`, click its icon and pick the heart (MO-13).
2. Move it with ↑ to just after Hiking Switzerland Mobility.
3. Delete the Services folder (✕ in its header).

**Expected:** the new folder is empty ("Empty, so not in the dock"), named and with a heart; ↑/↓ move it a place
at a time (disabled at the ends); Services' items go to **Not in this mode**. Hiking day and Base map have ↑/↓ but
no ✕ and no icon picker.

### MO-05 Items
1. Move **Webcams** to Favourites with its **Move to…** select; move it up/down inside Favourites.
2. ✕ **Car sharing**; in **Not in this mode** check its folder and **Add** it back.
3. Untick **Relief** in Base map; untick **Clone to My Hikes** in Actions.

**Expected:** each item is in one folder only; ✕ moves it to Not in this mode, where its **Add to** folder is the one
it has in Summer (or the first folder when this mode has no such one). Snowshoe and Winter hiking are listed there
from the start.

### MO-06 Drag and drop (desktop)
1. Drag an item by its row onto another item, then onto another folder, then onto **Not in this mode**.
2. Drag a folder by its header (⠿) onto another folder, also onto one of its item rows.

**Expected:** a dashed or tinted highlight where it would land; items land before or after the row dropped on, at
the end of a folder, or off; folders take the place of the one dropped on. Nothing can be dropped into Hiking day
or Base map. The same moves as the buttons, saved at once.

### MO-07 Using a custom mode
1. Switch to the edited mode in the mode switcher.

**Expected:** the round button has the mode's icon and colour (MO-13); the dock shows its folders in its order, with their names and
icons (Favourites with a heart, a tip `Favourites: Webcams` when on); what it turned off isn't in the dock, on the
map or in the panels (no relief tile without Relief; no Clone in the stage panel's toolbar without it). The URL says
`mode=c-…`.

### MO-08 Editing the mode in use
1. With the custom mode in use and Lifts on the map, open Modes → Edit and ✕ **Lifts**.

**Expected:** the lifts leave the map and the dock at once (the URL's `ov=` loses `lifts`); no Save button.

### MO-09 Remembered
1. Reload the page.

**Expected:** the same mode in use, with its folders, names, icons and layers as left.

### MO-10 Delete a mode
1. With a custom mode in use: Modes → **Delete** on it, Cancel; then again, OK.

**Expected:** "Delete the mode “…”?"; OK removes it from the list and the switcher, and Walter is in Summer, with
Summer's layers.

### MO-11 A link to a custom mode elsewhere
1. Copy the URL of a custom mode; open it in a private window.

**Expected:** Walter opens in Summer (that browser doesn't have the mode); the rest of the link (stage, map,
layers Summer has) still works.

### MO-12 Phone
1. On a phone (or device mode at 360 × 740): Modes → Copy Summer → edit.

**Expected:** the dialog scrolls and nothing is wider than the screen; each item's name has its own line, with
its ↑ ↓ Move to… ✕ below it, big enough to tap; every move works with the buttons alone (no drag handles shown).

### MO-13 Icon gallery
1. Edit a custom mode; click the icon left of its name.
2. Pick teal, then type `mount` in the search and pick the snowy mountain.
3. Click a folder's icon (not Hiking day or Base map); pick the amber signpost; open it again, pick red.
4. Open a gallery and press Escape; press Escape again.
5. Reload.

**Expected:** the gallery opens under what it's for: 11 colours, a search box and about 90 icons in the chosen
colour (the one in use outlined); a folder's also starts with the dock's own icons (SchweizMobil, trails, My Hikes,
Services, Places). Picking an icon closes it; a new colour recolours the icon in use at once. The mode's icon and
colour show in the list, in the switcher (the round button in the mode's colour) and the folder's in the dock.
The first Escape closes only the gallery, the second the dialog. All as left after the reload.

### MO-14 A colour on a dock icon (regression)
**Needs:** the custom mode in use, its Services folder still with the dock's own icon.
1. Edit the mode; open the gallery of Services; click green.
2. Pick the Services icon in the gallery's top row.

**Expected:** at once, in the editor and in the dock, Services becomes a grid glyph on green (the dock's own icons
have their own colours, so a colour turns them into their nearest glyph: Places a map pin, My Hikes a route,
SchweizMobil footprints, Hiking trails a signpost); the gallery stays open with the grid marked. Step 2 brings the
original Services icon back. Not: the colour marked but the icon unchanged, nor the icon grey (a folder with
nothing on is only faded, its colour still showing).

### MO-15 Winter's base map
**Needs:** a private window (no layers kept for any mode yet).
1. Switch to **Winter** with the mode switcher (bottom left).
2. Pick **Grey** in the base map stack, switch to Summer, then back to Winter.
3. In Modes, **Copy** Winter and switch to the copy.

**Expected:** step 1 shows swisstopo's winter vector map (snow-white mountains, sharp labels and peak icons over the
snowshoe and winter trails; the base map stack says "Winter"), Summer is still on Light;
step 2 keeps Grey for Winter and Light for Summer; step 3 starts the copy on the winter map. A link with
`mode=winter&base=…` opens on the link's base map.
