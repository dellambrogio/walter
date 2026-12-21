# My Hikes

**Switched off for now** while the UI is reworked: `FEATURES.myHikes` and `FEATURES.drawHike` are `false` in
`app/src/ui/shared/features.ts` (the code stays; a flag brings it back). Nothing below shows in the app until then:
no My Hikes in the dock, no drawing, no Edit mode, no Clone to My Hikes, no export or import in Settings.

The visitor's own hikes: drawn on the map, saved in this browser, shared as a link. The code is in
`app/src/ui/my-hikes/` (`MyHikesList.tsx`: the list; `MyHikesPanel.tsx`: a hike; `editing.ts`: the drawing;
`hikeName.ts`: its automatic name), the drawing on the map in `map/MapView.tsx`, Edit's bar in `modes/EditBar.tsx`.

## The list

- Opened by the [dock's](dock.md) **My Hikes** (a dot under it while in use); in the panel's place
  ([panel.md](panel.md)).
- **+ New hike** (starts Edit), **Show my hikes on the map** (the same switch as the Layers drawer's), then every saved
  hike, the newest first; a click opens it.
- Empty: "No hikes yet. Draw one with New hike: the line follows the hiking trails."
- "Kept in this browser. Export or import them in Settings."
- A hike opened from the list, closed, comes back to the list.

## A hike

- **Its name**, a field: until given one, named after its ends ("Grindelwald → Kleine Scheidegg", "Grindelwald round
  trip", "Around Grindelwald", "Hike to Grindelwald"); emptied, the automatic name again.
- Its facts (length, time, ascent, descent, how much is on roads), the stops at its ends, the weather along it, the
  [day there](trip.md): like a stage.
- **Its actions in the mini dock** ([mode-bar.md](mode-bar.md)): **Edit** (move, add or remove its points), **Share**
  (a link with its points), **Export GPX** (on a phone to the share sheet: the swisstopo app or another), Preview,
  Panorama, **Delete** (asks first).

## Drawing (Edit)

- On the map ([map.md](map.md)): a click adds a point, the line routed along the hiking trails; drag a point to move
  it, Alt+click or its menu to remove it, a handle on each leg for a point in between.
- In the mode bar: Undo, Redo, Reverse, Close the loop, Clear, and Save (a new hike) or Done (a saved one).
- **Leaving with unsaved changes asks first** ("Discard the unsaved hike?"); a saved one's × puts it back as saved.
- Draw new hike is an action of the activity: not in Winter hiking (it routes on the summer trails).

## Rules

- **Kept in this browser only**, never on a server; Export and Import (Settings) move them between browsers.
- **A shared link holds the hike itself** (its points and its name, `#hike=…&name=…`): it opens in anyone's Walter,
  routed again, without being stored anywhere, and can be saved there.
- **My Hikes lie above the stages** and win a click; they draw in their own colour, dashed, on a white casing.
- **An unsaved drawing is never in a link** ([mode.md](mode.md)).
