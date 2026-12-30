# My Hikes

The visitor's own hikes: drawn on the map, saved in this browser, shared as a link. The code is in
`app/src/ui/my-hikes/` (`MyHikesList.tsx`: the list; `MyHikesPanel.tsx`: a hike; `editing.ts`: the drawing;
`hikeName.ts`: its automatic name), the drawing on the map in `map/MapView.tsx`, Edit's bar in `modes/EditBar.tsx`.

## The list

- The third **drawer on the right**, its tab under Layers and Legend (`map/MapDrawers.tsx`), in an activity that has
  My Hikes; not in the dock. Like the others: one open at a time, closed by its tab, its × or Escape, beside an open
  panel on a desktop (a hike opened from it leaves the list there), stepping aside for it elsewhere ([legend.md](legend.md)).
- **+ New hike** (starts Edit), **Show my hikes on the map** (the same switch as the Layers drawer's), then every saved
  hike, the newest first; a click opens it.
- Empty: "No hikes yet. Draw one with New hike: the line follows the hiking trails."
- **Save a copy**: a line over the list once 3 hikes have no copy ("Your 3 hikes are only on this phone.", "in this browser" on a computer), then again
  only for 5 more; a copy (as Data's Export) or its × (Not now) puts it away, and imported hikes have one. Never a pop-up; not in the Android app, which can't save a file.
- "Kept in this browser. Export or import them in Data." (the link opens Data at User data)
- A hike opened from the list, closed, comes back to the list (the drawer stays open behind the panel); so does a new
  hike left.

## A hike

- **It looks like a stage's panel**, built from its parts (`route/RoutePanel.tsx`): the same head with its grip and ×,
  title, facts, stops, folding sections, fonts and spacing. Only its colour is its own, the one its line has on the map.
  A change to one is a change to both.
- **Its name**, a field that looks like a stage's title, its box showing under the mouse, while typing or empty: until given one, named after its ends ("Grindelwald → Kleine Scheidegg", "Grindelwald round
  trip", "Around Grindelwald", "Hike to Grindelwald"); emptied, the automatic name again.
- Its facts (length, time, ascent, descent, and in the note under them how much is on streets), the stops at its ends, the weather along it, the
  [day there](trip.md): like a stage.
- **Its actions in the mini dock** ([mode-bar.md](mode-bar.md)): **Edit** (move, add or remove its points), **Hiked** (the tick: green in the list and the results, a ✓ in its tip on the map; Hide hiked leaves it out; kept with the hike, also when it's changed, exported or imported), **Share**
  (a link with its points), **Export GPX** (on a phone to the share sheet: the swisstopo app or another), Flyover,
  **Delete** (asks first).

## Drawing (Edit)

- No Export GPX or Share while drawing: the mini dock has them once it's saved.
- On the map ([map.md](map.md)): a click adds a point, the line routed along the hiking trails; drag a point to move
  it, Alt+click or its menu to remove it, a handle on each leg for a point in between.
- **A point no path leads to says so by itself**, on the map and in the panel (a phone's card too): the points stay, but no
  line, handles or stats of the points before, and no Save, until it's undone, moved or removed.
- In the mode bar: Undo, Redo, Reverse, Close the loop, Clear, and Save (a new hike) or Done (a saved one).
- **From and to the stop**: under a stop the hike doesn't reach, **Start from …** or **End at …** adds a point there, so
  the walk is in the length, time and profile, and the plan adds none (`drawnStop`). Always the visitor's choice, never
  added by itself; not for a stop below a lift.
- **Leaving with unsaved changes asks first** ("Discard the unsaved hike?"); a saved one's × puts it back as saved.
- Draw new hike is an action of the activity: not in Winter hiking (it routes on the summer trails).

## Rules

- **Kept in this browser only**, never on a server (from the first one saved, the browser is asked not to clear it: `storage/persist.ts`); Export and Import (☰ Walter → Data → User data) move them between browsers.
- **A shared link holds the hike itself** (its points and its name, `#hike=…&name=…`): it opens in anyone's Walter,
  routed again, without being stored anywhere, and can be saved there.
- **My Hikes lie above the stages** and win a click; they draw in their own colour, dashed, on a white casing.
- **An unsaved drawing is never in a link** ([mode.md](mode.md)).
