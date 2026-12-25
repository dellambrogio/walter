# Search and filters

Finding a hike, a trail or a place: the search bar, the filter chips and the results. Using them is the Search mode
([mode.md](mode.md)). The code is in `app/src/ui/search/` (`FilterPanel.tsx`: the hikes'; `TrailFilterPanel.tsx`: the
ski trails' and sledge runs'; `chips.tsx`: the parts both share; `filters.ts`, `trailFilters.ts`: the tests, the sort
and the link; `PlaceResults.tsx`, `usePlaces.ts`: the places).

## What the activity lists

- **Hikes** in an activity with a hike level or My Hikes (Hiking, Winter hiking): the stages and the visitor's own
  hikes (`FilterPanel`).
- **Trails** in one with ski trails or sledge runs and no hikes (Cross-country skiing): `TrailFilterPanel`, with the
  same search bar.
- **Nothing** in the other sports (Cycling): no chips, and the results say so ("its routes are on the map"). Places
  are still found.

## The search bar

- **Top left**: **☰ Walter** (About, Data, Settings: a small icon each, Settings always last) at its left end, the search box ("Search hikes and places"), the
  **lens** at its right end.
- Typing, or the box getting the focus, opens the results; the lens shows them, and while they show is a **‹**
  that hides them. On a phone, the keyboard's Search puts the keyboard away to show the results.
- **Words find** a hike when each one starts a word of its route's name or of a stage's start or end, or is the route
  number ("grindel" finds Grindelwald); accents and case ignored ("zurich" finds Zürich).
- **Places** (towns, regions, peaks, valleys, lakes: swisstopo's names, asked live from 2 letters) are listed above the
  hikes. Picking one moves the map there and **empties the search** (its words would hide every hike there whose
  name doesn't match).

## The filter chips

- **Only while the results are open**, in a row under the search bar. Closed with filters set, a **pill** ("Filters ·
  3") takes their place: a click opens the results and the chips again, its × clears them. No filters set, nothing
  shows.
- A chip with a **▾** opens a popover under it (a range, or grades); one at a time, closed by a click outside or
  Escape. A chip in use is pressed and says its value ("≤ 15 km", "Fitness: easy"); unset, it says its name.
- A range's top end means **"and more"**; at its bounds it doesn't filter, so a hike without the value still matches.
  Grades: nothing picked is any; the first click picks only that grade.
- **Clear** (while a filter is set) resets every filter. It leaves **Map area only**, which is a scope, not a filter:
  not counted in the pill either.

### The hikes' chips

| Chip | What it keeps |
| --- | --- |
| **Map area only** | the hikes in the part of the map seen (moving the map updates the list); off when the page opens |
| **Length**, **Time**, **Ascent** | ranges: km, hours, metres up |
| **Fitness**, **Technique** | the grades: easy, medium, difficult |
| **Distance from <station>** | straight line from the start station (Settings); only with one set |
| **Transport**, **Whole day** | public transport each way, the day door to door; only when the travel times are known |
| **Snow** | the snow depth on the hiking day (today without one); only with the Snow layer on |
| **Dry**, **Sunny**… | the weather on the hiking day; only with the Weather layer on |
| **Above fog** | reaching above the sea of fog, or none, and not overcast; only with the Fog layer on |
| **Favourites** | the hikes starred in their panel |
| **Hide done** | all but the hikes marked as done in their panel; only once there is one (or while it's on) |

### The trails' chips

Map area only; **Ski trails** / **Sledge runs** (only in an activity with both: a click shows only that kind, a second
both again); Length, Time, Ascent, Descent (sledge runs), Difficulty, Style (groomed for classic or skating), Distance
from the station; **Lit** (lit in the evening); **Wind** (the day's gusts at most, with the Wind layer). An activity
with one kind has no kind chip, nor the other kind's chips.

## A layer's chips

- **Shown only while their layer is on** (Weather, Fog, Snow, Wind): a hidden chip keeps its value but doesn't filter
  and isn't counted.
- **Greyed out, saying why**, while the layer can't answer: its forecast loading, or no forecast for that day. It filters again
  once it can.
- **No hiking day picked**: Snow and Above fog go by today, as their layers on the map do; Dry and Sunny are greyed out ("Set a
  hiking day in the calendar first").

## The results

- In a drawer on the left, as tall as its list, up to the bottom of the window (above the dock in one under 1180 px
  wide); **on a phone a sheet**, opened at half the screen, in the open panel's
  place (it's back when they close), dragged down to close.
- **Places**, then **Hikes**: a **Sort by** (Length, Time, Ascent, Distance from the station, Travel, Name), a **Group
  by** canton (the stages abroad last), and the count ("120 of 4,300 hikes", "12/120" with Map area only). The
  visitor's own hikes come first (found by name, length, time and ascent; none with Favourites, they have no star).
- Each hike: its level's colour, a star if a favourite, a green tick if done, the route and its stage number, from → to, km · time · ascent,
  the distance away, the travel there and back, the weather on the hiking day.
- **An empty list says why** and what to do: "No hikes match. Try widening a filter.", "None in this part of the map.
  Zoom out or move the map.", "No favourites yet: open a hike and tap its star."
- Hovering a hike shows it on the map; a click opens it (Detail) and, on a phone, closes the results and the keyboard
  so it shows.

## Rules

- **The map follows the filters**: a hike filtered out of the list is filtered off the map too.
- **One search bar** for hikes, trails and places: the trails' panel shares the hikes' words.
- **A link keeps the filters**, only those that differ from the defaults (`q=grindelwald&km=5-15&fit=easy,medium`; the
  trails' keys start with `t`).
- **A chip never filters what it can't know**: a layer's chip without its layer or its day is hidden or greyed, never
  silently narrowing the list.
