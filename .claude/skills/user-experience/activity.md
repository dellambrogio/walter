# The activity switch

What the visitor is out to do on their day (hike, winter hike, cycle, ski), which says what the app offers them. The
code is in `app/src/ui/activities/` (`activities.ts`: the activities and what each holds; `ActivitySwitch.tsx`: the
switch's icon and choices; `customActivities.ts`: the visitor's own) and the editor in `app/src/ui/dialogs/ActivitiesDialog.tsx`.

## What an activity is

An activity is a name, an icon, and its folders: the layers and tools it offers, in order, each in one folder. What no
folder holds is **off** in that activity: not in the Layers drawer, not on the map, not offered in the panels.

| Activity | Icon | Starts on | Holds |
| --- | --- | --- | --- |
| **Hiking** | a boot, amber | the Imagery Base Map | the hikes, the trails and the terrain, My Hikes (Draw), the weather, getting there, places, accommodation |
| **Winter hiking** | snowshoes, blue | the Light Base Map, Clouds on | snowshoe and winter hikes, the trails and the terrain, the snow and the avalanches, places, accommodation; no drawing or cloning (they route on the summer trails) |
| **Cycling** | a bike | the Imagery Base Map, cycling and mountain bike routes and their closures on | the cycling, mountain bike and skating routes, and what goes with a ride (bike rental, swimming…) |
| **Cross-country skiing** | a skier, turquoise | the Light Base Map, ski trails on | the ski trails, the hiking trails and the terrain, the wind, the snow and the avalanches, the centres, ski rental |
| *The visitor's own* | chosen from the gallery | the one copied's | what they put in its folders |

Every activity has two fixed folders, always there: the **hiking day** (the dock's calendar, holding nothing) and the
**base map** (the base maps, holding nothing else). A sport has no hikes: its list stays empty.

## The switch

- **A pill at the [dock](dock.md)'s left end**: the activity's glyph on its colour, its **name** and a **▾**, set apart from
  the map's tools by a line, so it reads as a choice and not as a layer (`Activity: <name>`). Never faded, with no dot.
- **The glyph shows the sport**, never the weather or the season (a sun or a snowflake would pass for a layer).
- **A short name where there's little room** ("Winter", "XC ski"): under the icon on a phone, and in a window 1180 to
  1299 px wide, where the dock sits between the results and the panel. A long name of the visitor's own is cut with an ellipsis.
- A click opens the activities in a popover above it, each with its badge and name, the current one checked, and last **Edit
  activities…** (the Activities dialog). A pick closes it; so do a click outside and Escape (only the pop, not a
  panel behind it).
- It's a dock popover like the others: one open at a time, in front of the panels and the sheets.
- Not in the dock when there's only one activity; it steps aside when the dock does.

## Changing the activity

- **The route open closes**: a stage, a trail or one of My Hikes, with its whole route and its connection's line; the map stays
  where it is. A hike being drawn stays open, as it would be lost.
- The **layers chosen are kept per activity**: leaving one keeps its base map, overlays and hike levels; coming back
  finds them. The first time, the activity's own base map and the overlays it turns on, with those that were on, and
  the trails and the weather if the activity left hasn't got them.
- What the new activity turns off goes off the map; if none of the hike levels chosen is left, its usual ones.
- **Remembered in this browser**; a new browser gets the season's (Winter hiking from December to February, Hiking the
  rest of the year). A link's `activity=` wins, and old ids (`summer`, `winter`, `mtb`, `skating`, `sledging`) still
  find theirs.

## The visitor's own activities

- Made only by **copying** one ("<name> copy"), in the Activities dialog: then renamed (unique, at most 30
  characters), given an icon, and its folders edited: added, renamed, moved, deleted (what it held goes off), items
  dragged between them. The stage's photos are a switch of their own, not an item (so is Clone to My Hikes, off for now: `FEATURES.clone`).
- Built-in activities can't be edited: a copy of one gets its glyph in violet, so it doesn't pass for the original.
- Every change is **saved and applied at once**; deleting the current one goes back to Hiking.
- The editor offers nothing this build can't show.
