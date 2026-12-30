# Panels

What the visitor opened on the map: a hike, a trail, a place, a point. The code is beside what each shows:
`route/RoutePanel.tsx` (a stage), `trails/TrailPanel.tsx`, `my-hikes/MyHikesPanel.tsx`, `centres/CentrePanel.tsx`,
`panels/` (webcam, place, closure), `panorama/PanoramaPanel.tsx` ([panorama.md](panorama.md)); their sections in
`sections/` and `trip/`, the phone's sheet in `shared/Sheet.tsx`.

## The panels

| Panel | Opened by | What's in it |
| --- | --- | --- |
| **Stage** (Detail) | a click on a hike, a result, a link | its route, stage *n* of *m*, SchweizMobil ↗; a winter trail's status today; ← Stage, Whole route, Stage → ; the route's name, from → to, Length, Time, Ascent, Descent; the stops at its ends; SchweizMobil's text; Elevation (the profile, its spot shown on the map); the weather by day; the day there by public transport (or a hint to set a start station) |
| **Good hikes** (`suggest/`) | by itself once a day, when Walter isn't opened on something; the chip Good hikes beside Filters ([search.md](search.md)) | "Good hikes for Wed 30 December": six cards, 3 × 2, on a phone three below each other, the picture beside the text; each a picture of the hike (on a wide screen in 3D, `view3d.ts`: the winter map for a winter trail, aerial photos for the others, the flat map until it's ready, a small spinner in its top right corner meanwhile, or if it fails; on a phone the flat map; swisstopo's, credited by the map's ©) with Switzerland's outline in its corner and a dot where the hike is, its name, ends, length, time, ascent, "Open today" or not known for a winter trail, and the list's line for the day; below, **Previous day** and **Next day** in the middle (on a phone at the left, for room) change the hiking day, as the dock's calendar does (from today to the forecast's last day, greyed out at the ends), and **Explore** on the right closes it, to look round the map |
| **Trail** | a ski trail or sledge run | like a stage: its facts, profile, weather, wind, the routes it's on and their status, the day there |
| **Route** (`rides/RidePanel.tsx`) | a cycling, mountain bike or skating route, or a stage of it | a route with stages opens at the one clicked, everything below being the stage's: ← Stage 1, **Whole route**, Stage 3 → above it, as on a hike. The whole route has how many stages in the Time's place, and lists them, each opening in its place, the map going to it. Like a trail: number and name, SchweizMobil ↗, from → to, fitness and technique, Length, Time ("~": our estimate from length and climb, its pace said below), Ascent, Descent; **what's closed on it** on the day picked (`rides/RideClosures.tsx`), as a hike's warning but without a verdict, as a long route can still be ridden: how many, then three (those without a detour first; Show more for the rest), each unfolding what the canton says, or "no closures found", or "Not checked", and a line on the phone's card; **Also on this road**, the other routes where the map was clicked, each opening in its place; Elevation (as a trail's, dashed by bus, train or lift); **Surface**, paved, unpaved, single trail: a bar on the profile's scale, the rougher the paler (the map's dashes can't be read that short), and the km and share of each; **Traffic**, the same way, from cold to hot, blue for little to red for busy, grey beside a road, and its busiest road's vehicles a day (a model's average day, said below; never as if it were now); **Weather** and the **Plan** ([trip.md](trip.md)), as a hike's, at the estimated riding time, with a line on taking a bike on the train (not a whole route's with stages, which takes days); its stages; Share in the mini dock |
| **One of My Hikes** | the My Hikes drawer's list, the map, a result | like a stage (stops, weather, the day there), Edit by its pencil, Share as a link |
| **Centre** | a cross-country centre | what's there, its trails and routes, the webcam, the day's weather, snow and wind, the day there |
| **Webcam** | a webcam | "Webcam: " and its name, with its layer's colour; its latest image: a 360° panorama scrolled sideways, renewed while open; then a list: the copyright, when the picture was taken if known (only a Roundshot says when; also under the name full screen) and how often it's renewed, and a link to its page; **Full screen** (in its mini dock, and at the panel's top right) shows it over the whole window, a minimap of Switzerland at the bottom right (on a phone top left, below the title) saying where it is (a click on it goes to the closest camera there), with North, East, South and West (or the arrow keys, or W A S D, the letter on each button where there's a mouse) to the closest camera with a picture that way and **Go there** to the map up close on the one shown (`panels/WebcamCarousel.tsx`); closed, the panel and the map are on the last one |
| **Viewpoint** | a viewpoint | laid out like a webcam: "Viewpoint: " and its name (just the type without one), with its layer's colour; the [Panorama](panorama.md) from there, also **Full screen**, as a webcam; then a list: the credit (linked to OpenStreetMap), what's known of its description, height and opening hours, and its links (website, Wikipedia) |
| **Place** | a hut, fountain… | laid out like a stage: its type with its layer's colour, its name, description, its Wikipedia link in that text, and height (what isn't known isn't there: without a name, just the type), then Photos (Wikimedia Commons, sideways); its website in the mini dock, OpenStreetMap's in the credit at the end |
| **Closure** | a closure or detour of a trail or route | where, why, how long, the cantons' links |
| **Panorama** | Panorama | the view from a point ([panorama.md](panorama.md)) |

## Where it is

- **On a wide screen, top right**, left of the [map buttons](navigation.md)' strip, 360 px wide, as tall as its content, up to the whole height of the window with its mini dock or Edit's bar below it. In a window under 1230 px wide, and for the wider Panorama, it
  stops above the dock; in landscape on a phone the full height, the dock stepping aside.
- **On a phone, a bottom sheet** (`Sheet.tsx`). A detail panel (stage, trail, hike, centre, place) opens as a **peek**, its
  summary card (the name; km · time · ascent; the connections picked, the day's weather), so the map shows what was
  picked; its head is dragged or tapped up to half and full height, and down again. A webcam's
  opens at half, since its picture is what it's for.
- Every detail panel folds to its summary card on a wide screen too (the pill's arrow, the grip at its top, or the one
  at its bottom, both fixed: only the content between them
  scrolls, and only it has a scrollbar), and opens at the height last
  picked (the same for a stage and a hike, and for a trail and a centre; a place's and a webcam's their own; a hike being drawn opens whole).

## The good hikes

- **For whoever doesn't know where to go**: the list's order Best for this day (`search/bestForDay.ts`), but only what's really good (`suggest/pickHikes.ts`): no warning, not wet nor in
  the fog, 1 to 6 hours, no connecting path, never a trail reported closed, those reported open first. **Rather fewer cards than a bad one.**
- **A day without a good one still has hikes**: the first card (on a phone the first row) is a warning, "Not a good day for winter hiking" with what speaks against it, the others (five, two on a phone) the best of the rest in the list's order, never a trail reported closed, each with its own "Take care" or "Not advised".
- **In every activity, by what it has** (`suggest/outing.ts`): its hikes; without any, its ski trails and sledge runs (Good ski trails, by the Filters too); without those either, its rides (Good rides: the routes of the kinds on the map, a long one by its stages). The same cards, limits and order. A ski trail also gets "Take care" with under 10 cm of snow or gusts from 70 km/h; a ride's time is "~", our estimate.
- **Spread over the country** (25 km apart, while there are enough), never two of one route. They follow the hiking day, the activity and the filters.
- **Open or closed, never folded**, unlike the others: only a ×. The rest of the app is dimmed behind it (dark, see-through, not blurred), the search bar and the dock too: a click there closes it, and does nothing else. Opened from its chip it closes the list and any other panel.
- **Once a day by itself**: away once closed or a hike was picked; within the visit it's back when that hike closes. Never over the Welcome, a search or another panel.
- **In the middle**, on a phone too, unlike the others: from below the search bar to above the dock, the cards filling it, as it's what one starts with. The results take its place; an open drawer stays beside it. On a short phone the cards scroll.

## Rules

- **The buttons at the top right, always in this order**, joined in one outlined pill: **fold** (an arrow, the way the panel goes: up on a wide
  screen, down on a phone) to the summary card, where the arrow turned round opens it whole (on a phone a tap on the card does),
  **full screen** (a webcam and a viewpoint only), **×**. All in the text's colour, and pointed at with a mouse
  white on dark red (`--main`), all three alike; the button around bigger, for a finger. A closure and the
  Panorama have just the ×, a pill of its own, as the drawers and dialogs do.
- **One panel at a time**: a click on another thing opens it in its place. The drawers stay beside it on a desktop ([legend.md](legend.md)), on a phone their tabs stay above its sheet, and on a tablet they hide while one is open (but for Layers opened from the dock's More layers, over it); the
  results' sheet takes its place on a phone, and it's back when they close.
- **Closed by its ×**, which goes back to Navigation ([mode.md](mode.md)); the buttons stay at the top while
  the rest scrolls.
- **Its actions are in the mini dock**, not in the panel: a stage's favourite, Hiked, Flyover
  and Share, a webcam's or a viewpoint's Full screen or a place's links sit in a bar just below the panel, as wide as it (Navigation only;
  [mode-bar.md](mode-bar.md)); the panel's top has just the buttons above.
  A stage's SchweizMobil ↗ is a link to its source, not an action: a button at the panel's top, right of the route and, under it, the stage's number.
- **The same look for every detail panel**, a place's too: the head that folds it, the type with its coloured dot, the
  name as the first section's title, sections that fold, 360 px wide. A webcam's and a viewpoint's are simpler: its type and name on one line, the picture or panorama, a list of notes; nothing folds but the panel.
- **The same sections in the same order** for everything walked or skied (stage, trail, hike, centre): facts, the
  stops, the profile, the weather, the day there. A new kind of hike gets them too.
- **A stop is the visitor's to choose**: at each end the quickest to walk to, in a drop-down field (as the Plan's: [trip.md](trip.md)) that lists the others, each with its walk; 🚏 beside it shows it on the map; the
  one picked is kept for that hike (`storage/stopPicks.ts`), and the map, the connections, the plan and the Flyover follow.
  With none near, the closest are offered, marked as far (`route/StopRows.tsx`). If they can't be loaded, their place says so, with **Try again**.
- **The map shows what the panel points at**: the profile's spot, a photo's place and direction, a stop and its trail
  end, the connections' line.
- **What depends on the day says which**: the Weather is a drop-down field (as the stops' and the Plan's) with the hiking day's forecast,
  today's without one; it pulls down the next 7 days, and a day picked there becomes the hiking day and unfolds its hours.
- **A day that isn't right for the hike says so at the top** of a stage's and a My Hike's panel, and in a line on the folded card (`route/DayWarning.tsx`, `route/dayCheck.ts`): **Take care** (amber) from 10 cm of snow on the way or
  under 1 h of daylight left at the end, **Not advised** (red) from 30 cm or an end after sunset, with its reasons. Whichever layers are on; the snow is the most along the whole line, at the trail's height (where the model's cell is over 150 m off it, the neighbour's nearest in height), from 30 cm with how much of the way has that much, and doesn't count on a snowshoe or winter hiking trail.
  **An end too late comes with a way out** (`route/earlierTrain.ts`): **Leave at 07:04 instead**, the last connection that leaves 1 h of daylight, else the last that ends before
  sunset; a click picks it in the Plan. With none (or only before 05:00), it says so, and how long a hike would fit. Not offered from 30 cm of snow (no train makes that a good day), nor when the timetable can't be reached.
  The end is the Plan's, so sunset needs a start station. With nothing against it there's no warning, and never an "all good".
  **What was looked at is always said**, in a small grey line in the warning's place, or under its reasons ("Wed 30 December: no closures found · avalanche danger below level 3 · up to about 4 cm of snow"; the snow on a
  snowshoe or winter trail too), "checking …" while it's asked, and apart from it **Not checked:** with why (a service that can't be reached, a day or place without a forecast or bulletin). The folded card has only what wasn't checked.
  **Closures on the way** (`route/closedWay.ts`), in force that day: **Not advised**, or **Take care** with an official detour, on a snowshoe or winter hiking trail (it often runs on a hiking trail closed for the winter) and for a detour alone. A click on one
  unfolds the canton's words and links, the hike staying open; three at most, then how many more. Only what runs along the hike's line counts, not what crosses it. No train is offered on a closed hike. If they can't be asked, they're under Not checked.
  **Avalanche danger** (`route/avalancheOnWay.ts`), the SLF's bulletin in the regions on the way: **Take care** at level 3, **Not advised** from 4 (no train offered), where a problem's heights reach the hike, slopes up to 300 m over it too; level 5 everywhere.
  Unfolded: the problems, that it's for open terrain and not this trail, and the bulletin's link (its credit). It covers a day at most: for later days it's under Not checked. Without any bulletin (summer) nothing is said.
- **Nothing that can't load is shown broken**: a trail status, a text or a photo that can't be reached just isn't
  there; the whole stage failing says so.
- **A stage's start and end swap** with the button beside them (not in the mini dock): everything direction-bound follows (time, ascent, profile, S and E
  on the map, stops, day there, Flyover, Share), an open Flyover closes; its number, star, Hiked and SchweizMobil's
  text don't change. Not remembered: the next stage opened is its usual way round.
- A shared link reopens it (`#stage=…`, with `rev=1` when swapped).
