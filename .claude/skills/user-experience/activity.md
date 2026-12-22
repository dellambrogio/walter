# The activity switch

What the visitor is out to do on their day (hike, winter hike, cycle, ski), which says what the app offers them. The
code is in `app/src/ui/activities/` (`activities.ts`: the activities and what each holds; `ActivitySwitch.tsx`: the
switch's icon and choices; `customActivities.ts`: the visitor's own) and the editor in `app/src/ui/dialogs/ActivitiesDialog.tsx`.

## What an activity is

An activity is a name, an icon, and its folders: the layers and tools it offers, in order, each in one folder. What no
folder holds is **off** in that activity: not in the Layers drawer, not on the map, not offered in the panels.

| Activity | Icon | Starts on | Holds |
| --- | --- | --- | --- |
| **Hiking** | a sun, amber | the aerial photos | the hikes, the trails and the terrain, My Hikes (Draw, Clone), the weather, getting there, places, accommodation |
| **Winter hiking** | a snowflake, blue | the winter map, Clouds on | snowshoe and winter hikes, the terrain, the snow and the avalanches, places, accommodation; no drawing or cloning (they route on the summer trails) |
| **Cycling** | a bike | the aerial photos, cycling and mountain bike routes on | the cycling, mountain bike and skating routes, and what goes with a ride (bike rental, swimming…) |
| **Cross-country skiing** | a pine tree | the winter map, ski trails on | the ski trails, the wind, the snow and the avalanches, the centres, ski rental |
| *The visitor's own* | chosen from the gallery | the one copied's | what they put in its folders |

Every activity has two fixed folders, always there: the **hiking day** (the dock's calendar, holding nothing) and the
**base map** (the base maps; Relief its only item). A sport has no hikes: its list stays empty.

## The switch

- **The [dock](dock.md)'s first icon**, the activity's glyph on its colour (`Activity: <name>`), never faded, with no dot.
- A click opens the activities in a popover above it, each with its badge and name, the current one checked, and last **Edit
  activities…** (the Activities dialog). A pick closes it; so do a click outside and Escape (only the pop, not a
  panel behind it).
- It's a dock popover like the others: one open at a time, in front of the panels and the sheets.
- Not in the dock when there's only one activity; it steps aside when the dock does.

## Changing the activity

- The **layers chosen are kept per activity**: leaving one keeps its base map, overlays and hike levels; coming back
  finds them. The first time, the activity's own base map and the overlays it turns on, with those that were on.
- What the new activity turns off goes off the map; if none of the hike levels chosen is left, its usual ones.
- **Remembered in this browser**; a new browser gets the season's (Winter hiking from December to February, Hiking the
  rest of the year). A link's `activity=` wins, and old ids (`summer`, `winter`, `mtb`, `skating`, `sledging`) still
  find theirs.

## The visitor's own activities

- Made only by **copying** one ("<name> copy"), in the Activities dialog: then renamed (unique, at most 30
  characters), given an icon, and its folders edited: added, renamed, moved, deleted (what it held goes off), items
  dragged between them. Clone to My Hikes and the stage's photos are switches of their own, not items.
- Built-in activities can't be edited: a copy of one gets its glyph in violet, so it doesn't pass for the original.
- Every change is **saved and applied at once**; deleting the current one goes back to Hiking.
- The editor offers nothing this build can't show.
