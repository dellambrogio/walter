# My Hikes

The visitor's own hikes: drawn on the map, saved in this browser, shared as a link. The code is in `my-hikes/` (`MyHikesPanel.tsx`: a hike; `DrawTools.tsx`: the tools; `editing.ts`: the drawing; `hikeName.ts`: its
automatic name), the drawing on the map in `map/MapView.tsx`.

## The list

- The last part of Hikes (All, Cantons, Favourites, **My Hikes**), only for the activities that have them: **New hike**, and while it's empty **Import**; then the saved hikes, the newest first.
- **Show on the map** there and the My Hikes tile in Layers are the same switch; saving or importing turns it on.
- **Save a copy**: offered once 3 hikes have no copy, then again only for 5 more; never a pop-up.

## A hike

- **In a hike's [card](card.md)**, with the same figures, buttons and profile; only its colour is its own, the one its line has on the map. It's [planned](plan.md) like any other.
- **Its name** is a field: until given one it's named after its ends ("Grindelwald → Kleine Scheidegg"); emptied, the automatic name again.
- Edit, Hiked, Share (a link with its points), Export GPX, Fly along it, **Delete** (asks first).

## Drawing

- **In the same card**: its figures, **Save** (Done for a saved one) and Details; under them Undo, Redo, Reverse, Loop, Clear; **Cancel** at its top, the only way out without saving.
- On the map a tap adds a point, the line routed along the hiking trails; a point is dragged to move it, tapped (right-clicked) for its menu; a handle on each leg adds one in between.
- **A point no path leads to says so**, on the map and in the card: no line and no Save until it's undone, moved or removed.
- **Start from** or **End at** a stop the hike doesn't reach adds the walk to it; always the visitor's choice.
- **Leaving with unsaved changes asks first**; a saved one's Cancel puts it back as saved.
- Not in Winter hiking: it routes on the summer trails.

## Rules

- **Kept in this browser only**, never on a server; Export and Import (the menu → Data → Your data) move them.
- **A shared link holds the hike itself**: it opens in anyone's Walter and can be saved there.
- They lie above the hikes on the map and win a tap; dashed, in their own colour.
- An unsaved drawing is never in a link.
