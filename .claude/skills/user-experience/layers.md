# The Layers drawer

Every layer the activity offers, each with a switch. The code is `app/src/ui/dock/LayersDrawer.tsx` (the inside),
`dock/layerSections.ts` (its sections), `dock/tiles.tsx` (each layer's name and icon) and `map/MapDrawers.tsx` (the
drawer it shares with the [Legend](legend.md) and [My Hikes](my-hikes.md)).

## The drawer

- On the right, the whole height of the screen, sliding in over what's there; closed, only its tab ("Layers", above
  "Legend" and "My Hikes") shows on the edge. One drawer open at a time; its tab, its **×** or Escape closes it. It never opens by
  itself. **More layers**, in the dock's Layers folder, opens it too: beside an open panel on a desktop
  ([legend.md](legend.md)); elsewhere over it until it's closed or another thing opens.
- Not a mode: open in any mode, the map stays usable ([mode.md](mode.md)).
- Its header, the name and the **×**, stays put; what's under it scrolls. The same in the Legend and My Hikes.

## What's in it

- **A search on top**, staying put under the header as the layers scroll, over all of a layer's text, not only its name: its section, what it shows, its legend's words and
  its source (`dock/layerSearch.ts`). Every word typed has to start one of the text's words ("rain" finds Clouds, not
  what only says "terrain"). Only the sections and layers found stay, each with what it shows under its name, so it's clear why
  it's there, and a section's count is of those; Animate map stays with any of its kinds. Nothing found says so, and names the activity. The drawer opened
  again starts with an empty search.
- **A section for each of the activity's folders** ([activity.md](activity.md)), in its order and under its name, with
  how many of its layers are on ("Weather · 2"). The hiking day isn't one (it's in the [dock](dock.md)), nor Draw new
  hike (an action, not a layer); a folder left with nothing has no section.
- **Each layer a row**: its icon, its name and a switch, the whole row clickable. A hike level's icon is its line.
- **The base map's section**, always there: the base maps (a choice of one, each with its preview: picking one
  unpicks the other): the three that suit the activity, the one it starts with first, then the others under **More maps**
  (`orderedBaseMaps`, `basemap/basemaps.ts`); one picked there stays in the list when it's folded, and a search looks
  through them all. Then Shadow, Canton borders and 3D buildings (in every
  activity).

- **Animation, always the last section**, in every activity: **Animate map** over everything that moves (the same switch as
  in the dock's [Layers](dock.md)), then Guardian dogs, Wildlife (these two only where the activity has their
  layer), Birds, Public transport (lifts too), Hikers and skiers, Rain and snow (only where it has Clouds; off, the clouds still drift), all on at first (`dock/AnimationSection.tsx`). With
  Animate map off they're greyed out, each switch kept as it was; with reduced motion asked, all of it is.

## Rules

- **The drawer has every layer the activity has; the dock only the few that matter most** (its Weather
  folder, and its Layers folder: Shadow, Trails, Webcams and Viewpoints). The same switch in both stays in step: one state, two places.
- **What the activity turns off isn't here**: no greyed rows. Changing what's offered is the activity's job (the
  Activities dialog), not the drawer's.
- **A layer with no forecast for the hiking day is greyed out**, here and in the dock's Weather folder, with why under its
  name ("Until Sun 27 Dec"), and can't be switched: Weather, Sunlight, Clouds, Fog, Wind
  (`dock/forecastDays.ts`). It isn't drawn nor counted as on, but its switch is kept: it's back on a day it has. Snow depth
  and Fresh snow stay: their stations' measurements show on any day.
- **A switch acts at once** on the map and is kept in this browser per activity; the link carries the layers too.
  Animation's are the visitor's own: the same in every activity, never in a link.
- **Names and icons are the same everywhere** (`tiles.tsx`): the drawer, the dock's Weather and Layers popovers, the Activities
  editor. A new layer gets its tile there, its text in `layerSearch.ts`, its category in `activities.ts`, and its [Legend](legend.md) section if it
  draws colours or symbols.
