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
under **Your modes** with Edit, Copy and Delete, and in the mode switcher (bottom left) after Winter, with a violet
dot.

### MO-03 Name
1. Edit a copy; clear its name; type `winter`; then `Ticino walks`.

**Expected:** empty: "A name is needed"; `winter`: "Another mode has this name" (the name isn't saved); `Ticino
walks` (spaces and all) is saved, in the list and the switcher.

### MO-04 Folders
1. In the editor: **+ Add folder**, name it `Favourites`, click its icon and pick the heart.
2. Move it with ↑ to just after Hiking Switzerland Mobility.
3. Delete the Services folder (✕ in its header).

**Expected:** the new folder is empty ("Empty, so not in the dock"), named and with a heart; ↑/↓ move it a place
at a time (disabled at the ends); Services' items go to **Not in this mode**. Hiking day and Base map have ↑/↓ but
no ✕ and no icon picker.

### MO-05 Items
1. Move **Webcams** to Favourites with its **Move to…** select; move it up/down inside Favourites.
2. ✕ **Car sharing**; in **Not in this mode** check its folder and **Add** it back.
3. Untick **Relief** in Base map; untick **Copy to My Hikes** in Actions.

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

**Expected:** the round button is violet with a dot; the dock shows its folders in its order, with their names and
icons (Favourites with a heart, a tip `Favourites: Webcams` when on); what it turned off isn't in the dock, on the
map or in the panels (no relief tile without Relief; no Copy to My Hikes in a stage panel without it). The URL says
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

**Expected:** the dialog scrolls; the ↑ ↓ ✕ buttons and the selects are big enough to tap; every move works with
the buttons alone (no drag handles shown).
