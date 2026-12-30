# Search and filters

Finding a hike, a trail or a place: the search bar, the filter chip, the Filters drawer and the results. Using them is the Search mode
([mode.md](mode.md)). The code is in `app/src/ui/search/` (`FilterPanel.tsx`: the hikes'; `TrailFilterPanel.tsx`: the
ski trails' and sledge runs'; `presets.ts`, `PresetChip.tsx`, `FiltersDrawer.tsx`: the presets, the chip and the drawer; `chips.tsx`: the parts of a filter; `filters.ts`, `trailFilters.ts`: the tests, the sort
and the link; `PlaceResults.tsx`, `usePlaces.ts`: the places; `SearchBar.tsx`: the bar;
`near.ts`: the list round a place).

## What the activity lists

- **Hikes** in an activity with a hike level or My Hikes (Hiking, Winter hiking): the stages and the visitor's own
  hikes (`FilterPanel`).
- **Trails** in one with ski trails or sledge runs and no hikes (Cross-country skiing): `TrailFilterPanel`, with the
  same search bar.
- **Routes** in one with cycling, mountain bike or skating routes and neither of those (Cycling): `RideSearchPanel` (`rideList.ts`), of the kinds on the map (all, with none on): each day's
  ride, a long route by its stages, and the long one whole ("whole route, 9 stages", without a length: last by length, time or ascent), found by name, start, end or number. "closure on the way" where one is known. The filters filter the map too, a route
  staying while one of its stages passes; the words don't, as many routes share a road.
- **Nothing** in any other: the results say so. Places are still found.

## The search bar

- **Top left**: **☰ Walter** (About, Data, Send feedback, News on WhatsApp ↗ (a link to Walter's channel), Developer, Settings: a small icon each, Settings always last) at its left end, the search box ("Search hikes and places"), the
  **lens** at its right end.
- Typing, or the box getting the focus, opens the results; the lens shows them, and while they show is a **‹**
  that hides them. On a phone, the keyboard's Search puts the keyboard away to show the results.
- **Words find** a hike when each one starts a word of its route's name or of a stage's start or end, or is the route
  number ("grindel" finds Grindelwald); accents and case ignored ("zurich" finds Zürich).
- **Words filter, a place doesn't.** The words typed narrow the list and the map. A place picked puts its name in the
  box, and every hike there stays on the map.
- **Nothing clears by itself**: the box keeps its words, or its place, after a pick, with the results closed too. Its **×**
  (there while the box has something) clears the words, the place and its pin; typing over a place takes it away.
- **Places** (towns, regions, peaks, valleys, lakes: swisstopo's names, asked live from 2 letters) are listed above the
  hikes: the best three, the rest behind **More places**. A municipality and the village it's named after are one.
- **Picking a place** moves the map there (a pin on a peak or a village), closes what's open in a panel, and makes the list
  **Hikes near <place>**: every hike, the nearest first (by its nearer end; the sort is **Nearest**, until another
  is chosen), each saying how far it is, the visitor's own among them. A hike being drawn stays open: the place is
  where to draw it.
- **Connecting paths last**: SchweizMobil's short links between trails ("Verbindungsweg", `isConnector` in `filters.ts`) are found and listed, but after the hikes, sorted by anything but name or place.
- **Picking a hike** keeps the words or the place, and the list: on a phone the list is back when the hike closes.
- **The arrow keys** (`resultKeys.ts`): ↓ from the box goes into the list, ↑ and ↓ move through it (recent searches, places,
  hikes; a hike shows on the map as when hovered), Enter opens one, ↑ on the first or typing is back in the box.
- **Recent** (`RecentSearches.tsx`, `storage/recentSearches.ts`): while the box is empty, the last five searches above the
  hikes: places and hikes picked, words searched with Enter; a click does it again, each has a × of its own. Only
  those the activity can open; not My Hikes, which have their drawer. Kept in this browser, never in a link, nor is the place.

## The filter chip and its presets

- **One chip** (`PresetChip.tsx`) beside the search box (on a phone too, sharing the width), always there where hikes or trails are listed, the
  results open or not. It says **Filters**; with filters set it's red and says the preset on ("Easy going") or how many
  ("Filters · 3"), with a **×** that clears them. On a phone,
  to leave room for the words, only the number of filters and the ×, not the preset's name.
- **A click opens the presets**, each with what it filters under its name, then **All filters…**, which opens the
  Filters drawer. A preset picked closes the menu; the one on, picked again, clears.
- **Walter's three** (`presets.ts`): **Easy going**, **Good workout**, **Big day**, by how hard the day is:

  | | Hiking | Winter only (snowshoe, winter hiking) | Ski trails, sledge runs |
  | --- | --- | --- | --- |
  | Easy going | ≤ 3 h, ↑ ≤ 300 m, technique easy | ≤ 1 h 30, ↑ ≤ 150 m | ≤ 6 km, easy |
  | Good workout | 3–6 h, ↑ 300–1000 m | 1 h 30–3 h 30, ↑ 150–500 m | 6–15 km |
  | Big day | ≥ 6 h, ↑ ≥ 1000 m | ≥ 3 h 30, ↑ ≥ 500 m | ≥ 15 km |

  One of them on stays on from one season to the other, with that season's values (`withLevels`).
- **A preset sets every filter**, those it doesn't name to any. It leaves the search, the hiking day, the levels and Map
  area only.
- **The preset on is the one whose filters are those set**: kept nowhere, so a link, or a slider put back, finds it
  again. A filter changed, none is on.
- **The visitor's own**: once the filters are no preset's, the drawer offers **Save as preset…**, then a name. A saved one's name again
  replaces it (the button says Replace); Walter's names can't be taken. Its × in the drawer's menu deletes it, asking first.
  Kept in this browser (`storage/filterPresets.ts`), the hikes' and the trails' apart, never in a link (which has the filters).

## The Good hikes chip

- **After the filter chip** (`SuggestChip.tsx`), always there where there's something to suggest: **Good hikes**, **Good ski trails** or **Good rides**, by the activity. A click opens [the panel](panel.md). Not in ☰ Walter: that's for the app, not for where to go.
- **In a window up to 960 px wide only its icon** (sparkles). On a phone, the results' first row says it in words while the box is empty: "Good hikes for Wed 30 December".

## The Filters drawer

- One of the map's drawers on the right ([layers.md](layers.md)), without a tab on the edge: the chip opens it (`FiltersDrawer.tsx`;
  `HikeFilters.tsx`, `TrailFiltersForm.tsx`: the filters). The presets on top, in a **pull-down menu** that names the one on ("Pick a preset" with no filters, "None: your own filters" once
  one is changed), then every filter, each acting at once.
- **Its foot stays put**: how many match, and **Clear**, which resets every filter. It leaves **Map area only**, which is a scope, not a filter:
  not counted in the chip either.
- A range's top end means **"and more"**; at its bounds it doesn't filter, so a hike without the value still matches.
  Grades: nothing picked is any; the first click picks only that grade.

### The hikes' filters

| Filter | What it keeps |
| --- | --- |
| **Map area only** | the hikes in the part of the map seen (moving the map updates the list); off when the page opens |
| **Length**, **Time**, **Ascent** | ranges: km, hours, metres up |
| **Fitness**, **Technique** | the grades: easy, medium, difficult |
| **Distance from <station>** | straight line from the start station (Settings); only with one set |
| **Snow** | the most snow along the hike on the hiking day (today without one), at the trail's height, as in Best for this day; only with the Snow layer on |
| **Dry**, **Sunny**… | the weather on the hiking day, from 8:00 to 18:00 (the night doesn't count), as the hike's Weather says it; only with the Weather layer on |
| **Above fog** | reaching above the sea of fog, or none, and not overcast; only with the Fog layer on |
| **Favourites** | the hikes starred in their panel |
| **Hide hiked** | all but the hikes, My Hikes too, marked as hiked in their panel; only once there is one (or while it's on) |

### The trails' filters

Map area only; **Ski trails** / **Sledge runs** (only in an activity with both: a click shows only that kind, a second
both again); Length, Time, Ascent, Descent (sledge runs), Difficulty, Style (groomed for classic or skating), Distance
from the station; **Lit** (lit in the evening); **Wind** (the day's gusts at most, with the Wind layer). An activity
with one kind has no choice of kind, nor the other kind's filters.

### The routes' filters

`rideFilters.ts`, `RideFiltersForm.tsx`, `useRideSearch.ts`. Map area only; **Kind** (cycling, mountain bike, skating, those the activity has: a click shows only that kind, a second all again); Length, Time (our estimate), Ascent;
**Surface** (Paved: at least 90 %, Unpaved: half, Single trail: 20 %) and **On busy roads, at most** (over 5’000 vehicles a day), both only once the bundle has them; Fitness, Technique (a stage has
its route's; not known of any doesn't match); Distance from the station; **No closures**; Favourites; **Hide ridden**. A whole route passes no filter about a day's ride (length, time, ascent, surface, busy roads): its stages do.
Presets by time: Easy going ≤ 2 h 30 and ↑ ≤ 400 m, Good workout 2 h 30–5 h, Big day ≥ 5 h. The link's keys start with `r`. The good rides follow the filters too.

## A layer's filters

- **Shown only while their layer is on** (Weather, Fog, Snow, Wind): a hidden filter keeps its value but doesn't filter
  and isn't counted.
- **Greyed out, saying why**, while the layer can't answer: its forecast loading, or no forecast for that day. It filters again
  once it can.
- **No hiking day picked**: Snow and Above fog go by today, as their layers on the map do; Dry and Sunny are greyed out ("Set a
  hiking day in the calendar first").

## The results

- In a drawer on the left, as tall as its list, up to the bottom of the window (above the dock in one under 1180 px
  wide); **on a phone a sheet**, opened at half the screen, in the open panel's
  place (it's back when they close), dragged down to close.
- **On a wider screen, a detail panel's head and foot** (`ResultsSheet.tsx`): a grip at the top and one at the bottom, the arrows and **×** in one pill.
  Three heights: **whole** (as it first opens), **half** the column (a shorter list stays as it is), **a single result**, the open
  one if it's listed, else the one at the top of the list; scrolling goes one by one. **The up arrow** is a step smaller, **the down arrow** a step
  larger; a grip goes a step smaller, and from the single one to whole. The height stays as
  it was left: on a click in the search box, and closed and opened again; only words typed make a single one whole. After a grip or an arrow of the pill, the arrow keys
  go on from where the list is. × closes it, as the lens does.
- **Places**, then **Hikes**, under one line (`ResultsHead.tsx`, the trails' too): the title with the count beside it, small
  and grey ("120 of 4,300", "12/120" with Map area only, just "120" round a place), and at the right end the **sort**, a
  button without a border that names the order in use. Its menu has **Sort by** (Best for this day, Panorama, Length, Time, Ascent, Distance from the
  station, Travel, Name), a pick closes it, and for the hikes a switch, **Group by canton** (the stages abroad last). The
  visitor's own hikes come first, but round a place (found by name, length, time and ascent; none with Favourites, they have no star).
- **Best for this day** (`bestForDay.ts`, `useDayTests.ts`; the default; what it needs is loaded when the results first open) goes first by what speaks against a hike that day, by the panel's limits: nothing,
  Take care, Not advised, from the snow (not on snowshoe and winter trails), the closures, the avalanche danger and an end near sunset or after it. Then by the weather there (the fog too), the views along it (as far as the weather
  lets one see them; "great views" for the best fifth), how far it is (from the station, or the place picked) and whether it's a real outing (under 1 h scores less). Each says why ("Sunny · no snow · detour"),
  and only what's known. Whichever layers are on. **Not checked is never taken for nothing found**: what isn't known of any hike that day is said once, over the list ("Not checked for this day: avalanche danger."; the snow not with winter
  trails alone); what isn't known of one hike alone is in its line ("snow not checked"), and it comes after those checked.
- **Panorama** (`usePanoramas.ts`): the best views along the way first, whatever the day, each hike with its score ("Panorama 82 of 100"). Not offered without the scores in the bundle.
- **Best for this day is rougher than the panel**, which has the last word: the closures are those of the site's last deploy (`data/weather/ways.py`; none once two days old), the snow and the avalanche danger are by a
  point every 500 m, and the end is reckoned (from 9:00; with a station, its departure, 30 min and 50 km/h; plus lunch), as the timetable can't be asked for a thousand hikes.
- Each hike: its level's colour, a star if a favourite, a green tick if done, the route and its stage number, from → to, km · time · ascent,
  about how long the way from the start station takes (30 min and 50 km/h along the straight line, to the quarter of an hour, always "about": `search/travel.ts`), or with a place picked the km from it, the weather on the hiking day. **A winter trail says which it is in words** ("Snowshoe", "Winter hiking"), as they need other equipment and the dot alone doesn't tell. The
  weather and Best for this day's reasons are one line ("☀️ Sunny, −2…6 °C · no snow"); these lines wrap rather than cut a warning off.
- **An empty list says why** and what to do: "No hikes match. Try widening a filter.", "None in this part of the map.
  Zoom out or move the map.", "No favourites yet: open a hike and tap its star."
- Hovering a hike shows it on the map; a click opens it (Detail) and, on a phone, closes the results and the keyboard
  so it shows.

## Rules

- **The map follows the filters**: a hike filtered out of the list is filtered off the map too.
- **One search bar** for hikes, trails and places: the trails' panel shares the hikes' words.
- **A link keeps the filters**, only those that differ from the defaults (`q=grindelwald&km=5-15&fit=easy,medium`; the
  trails' keys start with `t`).
- **A filter never filters what it can't know**: a layer's without its layer or its day is hidden or greyed, never
  silently narrowing the list.
