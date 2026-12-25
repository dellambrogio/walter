# Release notes

What's new in Walter for the people using it, newest first. The version is `app/package.json`'s, shown in
About; a new version that changes what this browser keeps also brings a store migration
(`app/src/storage/migrations/`).

## Unreleased

- **Fresh snow:** a new layer under **Weather** shows how much snow fell in the last 24 hours at MeteoSwiss's stations, as "+27" (cm),
  measured every morning at 07:00. It goes with **Snow depth**: turn both on to see how much of the snow is new. In Hiking,
  Winter hiking and Cross-country skiing.
- **Stop the rain and snow falling:** **Layers** → **Animation** has a **Rain and snow** switch. Off, nothing falls in 3D and the clouds
  still drift.
- **Tickets from your calendar:** **Add to calendar** now puts links to buy the tickets in the event, there and back, at the connections
  you picked: one opens the SBB app, one sbb.ch.
- **Calendar and SchweizMobil at hand:** a hike's **Calendar** (Add to calendar) and **SchweizMobil ↗** are now with its other buttons, below
  the details, so they stay in view as you scroll. **Panorama** is no longer there: open it from a viewpoint, a ski trail or one of My Hikes.
- **Places look like hikes:** the details of a viewpoint, a hut, a fountain and the other places now have the same layout as a hike's:
  same width, sections that fold, and a small card on a phone, so you still see the map.
- **A viewpoint's panorama, in its details and full screen:** a viewpoint now opens on its **Panorama**, the view from there with its peaks
  named, and switches to **Photos**. **Full screen** shows either over the whole window, like the webcams: **North**, **East**, **South** and
  **West** take you to the next viewpoint, **Go there** back to the map. The arrow keys or
  **W A S D** do the same, and with **Shift** they turn the panorama. The other viewpoints you can see from there
  are marked in the view with a purple eye: click one to jump to it.
- **A calmer panorama:** dragging turns it along with the mouse, where before it spun wildly. The mouse wheel zooms it more slowly, and river names no longer show as blue smudges on the ground.
- **Search the layers:** the **Layers** drawer has a search on top. It looks in what each layer shows, its legend and its source
  too, not only its name: "thunderstorm" finds Clouds, "satellite" the aerial photos.
- **Closing a drawer is always at hand:** the name and the × of **Layers**, **Legend** and **My Hikes** stay in place while you scroll, and so does the Layers' search.
- **Birds easier to find:** with **Animate map** on, eagles and choughs now circle some 400 summits near the hikes instead of 30, a few of
  which were in the wrong place. They're bigger, with a pale edge, so they stand out from dark rock and in 3D.

## 0.8.8 (24 Dec 2026)

- **Choose what moves on the map:** the **Layers** drawer ends with **Animation**, a switch each for guardian dogs, wildlife, birds, public
  transport, and hikers and skiers, with **Animate map** over them all. The ☰ Walter menu has small icons too.
- **Preview starts at the hike:** a route's Preview now opens where the hike begins instead of on the train there. The
  ride is still in it: drag the scrubber back to see it.
- **Coloured trip lines by mode:** trains and metro are now red and white striped, buses yellow and white striped, boats
  blue and white striped, and lifts black and white striped (no longer all dark teal), with a soft dark edge so the white
  stripes stay clear on light maps.
- **Smoother, calmer map animations:** with **Animate map** on, vehicles, hikers and skiers move more smoothly without
  jumping as you zoom or switch between 2D and 3D, with richer miniature detail (headlights, pantographs, SBB yellow
  first-class stripe, double boat wake, seated skiers on chairlifts, skier powder wisps) and lighter CPU use. Below
  zoom 12 they show as small coloured dots (red trains, yellow buses, black lifts, blue trams and boats, teal hikers,
  blue skiers). Lift cabins are slightly smaller and stay above the terrain in 3D, and clicking a different route clears
  the previous route's animation straight away.
- **Wildlife, guardian dogs and alpine birds:** with **Animate map** on and zoomed in, deer, ibex, chamois and marmots
  wander inside enabled **Wildlife areas**, brown herd guardian dogs patrol enabled **Guardian dogs** alps, and flocks
  of golden eagles and alpine choughs circle Swiss peaks with flapping wings (hidden behind ridges in 3D). They move
  without the map being drawn again, so they take little of your battery.
- **Layers without a forecast for your day are greyed out:** pick a hiking day further ahead than Fog, Wind, Clouds, Sunlight
  or Weather reach and they're greyed out in the dock and in Layers, with the last day they cover. They come back as you
  left them on a day they have.
- **Webcams where they really are:** many webcams were shown at a hotel, hut or lift that only linked to them, some of them
  kilometres away. They're now at their real place, with their own name, and those whose place isn't known are no longer on
  the map.

## 0.8.7 (23 Dec 2026)

- **Webcam carousel:** an open webcam has a new **Carousel** button that shows it over the whole window. **North**, **East**,
  **South** and **West** (or the arrow keys) take you to the closest webcam with a picture that way, and
  **Go there** back to the map, at the webcam you're looking at. A minimap of Switzerland shows where it is;
  click it to jump to a webcam elsewhere.
- **Webcams no longer come and go as you zoom:** zoomed out you see the best ones, spread over the country (panoramas and
  sharp pictures first, then the best-known places), and zooming in adds more without taking any away.
- **Save in Settings:** a **Save** button at the end closes Settings. Your choices are still kept as soon as you pick them.
- **How fresh the data is:** **Data** now starts with when the forecast, webcams, stops, trails and places were last updated,
  and the data's version. The app's version is at the end of **About**.
- **Your data in one place:** exporting and importing My Hikes, what Walter keeps in your browser and **Reset** moved from
  Settings to ☰ Walter → **Data** → **User data**. Data's sections now open and close.
- **Easier to see what you're out to do:** the activity at the left of the dock now shows its name and an arrow, set apart from
  the map's tools: click it to switch between Hiking, Winter hiking, Cycling and Cross-country skiing. Hiking has a boot, Winter
  hiking snowshoes and Cross-country skiing a skier, no longer a sun, a snowflake and a tree.
- **Route numbers from further out:** winding routes show their number on the map too, so zoomed out you can tell which route
  is which (before, most had none until you zoomed in).
- **Webcams under a weather symbol:** hovering one shows the webcam and its picture, as a click opens it, no longer the weather.
  The same for huts, places and the other icons that open on a click.

## 0.8.6 (23 Dec 2026)

- **Twice as many webcams with a picture:** most Roundshot cameras that only linked to their page now show their latest
  panorama on the map and in the webcam panel.

## 0.8.5 (23 Dec 2026)

- **Webcams easier to see:** they're now bigger orange squares with a video camera, no longer green dots lost on the
  forests, and no longer look like the round black icons of a hike's photos.
- **Icons on a route open again:** clicking a webcam, place, hut, car sharing station or cross-country centre that sits on
  a route now opens it, not the route.
- **Nothing over the dock in a small window:** a hike's details and the buttons under them no longer cover the top of the
  dock when the window is narrow.
- **More layers:** the dock's Layers folder has a **More layers** button that opens the list of all the layers, over a hike's
  details too.
- **Share on phones and tablets:** Share now opens the share sheet on tablets used with a trackpad, mouse or pen too,
  and copies the link if the sheet can't open, where before nothing happened.
- **Data, next to About:** ☰ Walter now has a **Data** entry with the data providers, each with its credit, a link to
  every source's details and licences, and what stays in your browser and what is sent. About keeps to Walter itself, and
  says the time it was built too.

## 0.8.4 (22 Dec 2026)

- **Everything in the dock:** the activity button and the map view button (3D terrain, Animate map, North up, zoom) are
  now the first and last icons of the dock, no longer in the corners. On a phone the dock takes the whole width.
- **A Layers folder in the dock:** Shadow and Webcams are now together under one icon, **Layers**, right after Weather, with
  a switch each, in every activity.
- **Panels that use the whole height:** on a computer a hike's details, its buttons right under them, and the list of
  results now reach the bottom of the window, so more shows without scrolling.
- **Hikes and webcams no longer go missing:** when the site was being updated, or the connection dropped for a moment, the
  hikes or most webcams could stay off the map until the page was reloaded. Walter now asks for them again by itself,
  and for the fog, snow, wind and cloud maps too.
- **The loading ring tells the whole story:** it now also turns while the hikes and the layers you switch on (closures,
  wildlife areas, forests…) are loading, and until photos and places are all in. With Animate map on and a hike
  open, it no longer keeps turning for good.
- **Results from the whole map:** the list of results now starts with every hike that matches, wherever it is. **Map area
  only** is off until you tap it.
- **Webcams stay in 3D:** zooming in on the 3D map no longer makes webcams disappear where they touch a place name or
  another symbol.
- **No leftover tooltip:** clicking a hike on the map takes its tooltip away as its panel opens.

## 0.8.3 (22 Dec 2026)

- **Animate map, a clearer name for what moves:** the Motion switch is now called **Animate map**, and its icon is a
  folded map with a small play sign, in place of the runner and the train. It does the same: the trains, hikers and
  lifts move along the open route, the clouds drift, the rain and snow fall. It's in the new menu at the bottom right
  (below), and in Settings under Map → **Animate map**.
- **More room for the map:** the dock, the search bar, the panels and the buttons sit closer to the edge of the window.
- **One button for the map's view:** the buttons at the bottom right are now one, with a menu like the activity
  button's: **3D terrain**, **Animate map**, **North up**, **Zoom in** and **Zoom out**. When the map is turned, the compass shows
  beside it: click it to put north up again.

## 0.8.2 (21 Dec 2026)

- **My Hikes is back, in a drawer of its own:** a third tab on the right edge, under Layers and Legend, opens the list
  of your hikes, with those you saved before. Draw a new one with **+ New hike** (its tools are right under the panel), open one to see its details, laid out like a route's, or hide
  them all on the map. Clone to My Hikes, and exporting and importing them in Settings, are back too.
- **Zoom within bounds:** the map no longer zooms out past Switzerland and its neighbours, where there is nothing of
  Walter's to see, nor in past a single house or a path's turns, where the map only gets blurry.
- **A hike's buttons under its panel:** Favourite, Share, Preview and Panorama moved from above the dock to a bar right
  under the hike's details, as wide as the panel and each button's name below its icon. Webcams and
  places have one too, with their links and a viewpoint's **See the view**.

## 0.8.1 (20 Dec 2026)

- **Sunlight on the map:** a new layer, **Layers** → Weather → **Sunlight**, lights the map with a soft warm glow wherever
  the forecast has sun at the hour shown: between the clouds, and above the sea of fog, so you can see at a glance
  which peaks rise out of the fog into the sun. Brighter where the sky is clear, fainter when the sun is low, and
  gone after sunset; it follows the hour under **Time**.
- **Route numbers close up:** zoomed right in, in 3D especially, a route's number no longer repeats every few metres
  along the trail, small and without its box: it shows a few times, in its box, as further out.
- **Tidier photo icons on a hike:** the camera icons for a hike's photos are smaller, smaller still when you zoom
  out, and gone when you zoom out a long way. Where icons would overlap, only one is shown (the others appear as you zoom in, and are a step away in
  the photo viewer).
- **A clearer Time panel:** the hour you pick is large between ‹ and › (the day, until you pick one). The day's hours sit in an even bar coloured
  like their light, numbered underneath, and sunrise and sunset are flagged above it at their exact time. With a
  hike open and your start station set, the panel also shows your day on the same timeline: the train there, the
  hike, the train home. Tap **Leave**, **Start**, **End** or **Home** to see the light and the weather at that hour,
  so you can see whether you'll still be walking after sunset.
- **Motion in place of Play and Pause:** the map's Play / Pause button is now a **Motion** switch, so the only Play
  left is the Time button's, which moves the clock. Tap it to turn on or off everything that moves: the vehicles,
  hikers and lifts, the clouds drifting, the rain and snow. It lights up when on, and its runner and train take
  turns while things move. In Settings it's now Map → **Motion** (was Animation).
- **A dock of five:** the dock now holds at most five icons: the hiking day, Time, Weather, Webcams and Shadow.
  My Hikes is gone for now, with drawing a new hike and Clone to My Hikes, from the dock, Layers, Settings and the
  activity editor. The hikes you saved stay in this browser for when it's back.
- **Search results on a phone:** with the results open, the activity button and 2D/3D stay down in the dock's row
  instead of floating over the results, and the Motion switch steps aside until they close.

## 0.8.0 (20 Dec 2026)

- **A fresh start:** after so many changes, Walter forgets what it kept in this browser the first time you open
  this version: your settings, favourites, your own activities and each activity's layers. The Welcome shows again
  to pick your start station. My Hikes and cached photos stay.
- **Fog and clouds easier to see:** the fog, the overcast and the clouds are now a darker grey, so they stand out on
  the winter map's snow (and the light map) instead of fading into its white.
- **Fog in Cycling:** the fog is now in Cycling's Weather folder, after the clouds; it's off until you turn it on.
- **Cycling on the aerial photos, with the mountain bike routes:** Cycling now opens on the Aerial base map, with
  the mountain bike routes on next to the cycling routes, the first time you choose it. Change either; your choice is
  kept, as before.
- **Clouds in Winter hiking:** Winter hiking now opens with the clouds on, the first time you choose it. Turn them
  off; your choice is kept, as before.
- **Hiking on the aerial photos:** Hiking now opens on the Aerial base map, the first time you choose it. Pick
  another; your choice is kept, as before.
- **Accessible routes on in Hiking, in dark green:** the accessible routes are now on at first, with the national,
  regional and local ones, and a dark green dashed line in place of the grey one. Turn them off in Layers as before.
- **3D and weather by default:** every activity now opens in 3D, with the weather on, the first time you choose it.
  Turn either off; your choice is kept for that activity, as before.
- **Hiking routes in greens:** national, regional and local routes are now three greens, darkest for national and
  lightest for local, so you can see at a glance how far a route goes.
- **Winter trails in pinks:** snowshoe trails are now old rose and winter hiking trails a lighter pink (dashed, as
  before), in place of the violet they shared.
- **Presets are now activities:** Hiking, Winter hiking, Cycling, Cross-country skiing and your own are called
  activities (the switch bottom left, and **Edit activities…** at its end). Your own activities, the one in use,
  their layers and links shared before still work. New links say `activity=hiking` (no longer `preset=summer`),
  `activity=winter-hiking`, `activity=cycling` or `activity=xcski`.
- **Reset in Settings:** a new last section, **Reset**, in place of Delete my data. It deletes everything Walter
  keeps in this browser (My Hikes, favourites, settings, your own activities, every activity's layers, cached photos)
  and opens Walter again from its plain address, as on a first visit.
- **Clearer colours on the map:** the picked trip is dark teal, a colour nothing else on the map has, and the
  Preview marker's ring matches it. Cross-country ski trails are turquoise, as is the Cross-country skiing
  activity's icon, so they stand out on the snow depth and apart from the hiking greens. The deeper the snow, the
  darker its colour, all the way to the deepest. The avalanche bulletin's regions show their danger level as a number.
- **Map symbols easier to read:** places and SAC huts grow as you zoom in, so you can read their pictograms. SAC
  huts show a hut in front of a peak, hotels an H and guest houses a bed, and sights and picnic sites have colours
  of their own. A trip's legs are all as wide: trains solid, buses dashed, lifts dash and dot, walks dotted. Accessible
  and winter routes are as wide as the others, and the snow depths and avalanche levels are printed larger.
- **A clearer 3D view:** switching **3D** on tilts the map less (45°), so less is hidden behind the mountains. The
  far stops and places no longer pile up towards the horizon, and the sky by day is a quiet grey-blue.
- **Play and Pause on the map:** a new button by **3D** starts or stops everything that moves: the vehicles, hikers
  and lifts, the clouds drifting, the rain and snow (the same as Animation in Settings). With it paused, the clouds
  stand still too. While the day plays from the Time button, the hour shows over the clock, and a tap on it pauses.
  Storms flash much less often.
- **The Panorama is in an open route's mini dock, no longer in the dock:** open a stage, a trail or one of your
  hikes and its bar has **Panorama** after Preview; pick a point on the map for the view from there. A viewpoint's
  **See the view from here** stays as it was.
- **Show or hide your hikes from the My Hikes list:** a **Show my hikes on the map** switch under **+ New hike**,
  the same as the one in Layers. The dock's My Hikes is faded while they're hidden.
- **Click a day in a panel's Weather to make it the hiking day**, in a stage's, a trail's, a hike's or a centre's
  panel, as if picked in the calendar.
- **The base maps in Layers are rows with a switch,** like every other layer: switch one on and the one before
  goes off.
- **Places stay visible over the routes:** stops, stations, webcams, huts and places are now drawn over the
  stages, your hikes, lifts and the picked trip instead of under them. The areas (steep slopes, wildlife areas,
  guardian dogs, parks) lie under the canton borders and the trails, and the animated vehicles and hikers move
  over the weather symbols.
- **3D buildings:** a new switch in Layers, under Base map, raises the buildings from swisstopo's map to their
  height when you zoom in on a town or a village. With **3D** on they stand on the slopes; the trails and the
  names stay over them.
- **A first visit opens in the season's activity:** Winter hiking from December to February, Hiking in spring,
  summer and autumn. Once you pick an activity, Walter keeps it.

## 0.7.14 (19 Dec 2026)

- **Drawing a hike on a phone keeps the bottom row in place:** the preset switch and 2D/3D stay beside the dock,
  and the zoom buttons no longer show over the map while you draw.
- **A stage's photos are only on the map now:** the panel has no Photos section; the camera icons on the stage's
  line stay, and a click on one opens its photo full size.
- **The results list has a heading for the hikes** (or Ski trails, Sledge runs, Trails), like the places' above
  them, so it's clear where the places end and the hikes begin. The places keep their heading in view while
  their list scrolls.
- **Canton borders on the map:** a new switch under Layers → Base map, in every preset, draws the cantons'
  borders (swisstopo) in lilac over any base map, under the trails and hikes.
- **Group the results by canton:** next to Sort by, a Group by choice (**Canton**) puts the hikes under a heading
  for each canton they start in, in alphabetical order, with those wholly abroad last; the heading stays in view
  as you scroll. **None** gives the plain list back. Sort by, Group by and the count stay on one line.
- **Map area only is now a filter chip**, the first in the row above the results (hikes, ski trails and sledge
  runs), instead of a tick box in the list. Tap it to list everything that matches, wherever it is on the map.
- **A stage's panel folds to its summary card on a computer too**, as on a phone: the grip at its top leaves just
  the name, km · time · ascent and your connections, and a click on the card opens it whole again. **Walter keeps
  the size you pick:** the next stage you open, on a computer or a phone, opens folded, half or whole, as you
  left the last one.
- **The hour has its own icon in the dock: Time**, a Swiss railway clock right of the calendar, its hands at the
  hour picked. Tap it for a roomier panel: the hour in large type with the day under it, Play, the strip of hours
  and the day's sunrise and sunset; × goes back to any time. The calendar now holds just the month.
- **About and Settings are under ☰ Walter**, at the left end of the search box: no more gear button top right.
  The results list now opens with the lens 🔍 at the other end of the search box; the ‹ in its place closes it.
- **The spinning ring that says Walter is still loading is now red and beside the search box**, in a circle of its
  own, instead of by the dock. It shows from the moment the page opens, while the map first loads, while another
  base map, 3D terrain or the panorama fills in, and the first time the sea of fog, lift cables or vehicles load.
  Tap it to see what it is waiting for.
- **Walter starts faster**: the map's own icons (stage numbers, stops, places, weather symbols, vehicles…) are drawn
  the first time they show instead of all at startup, about 2 seconds less before the map moves smoothly.

## 0.7.13 (19 Dec 2026)

- **A tidier dock:** the hiking day; **Weather** (one icon for weather, clouds, fog and the rest of the preset's
  weather layers), **Webcams** and **Shadow**; then two tools: **My Hikes**, the list of your saved hikes (open one,
  or start a **New hike**), and **Panorama**. On a phone the dock shares the bottom row with the preset
  switch and 3D; the compass shows only once you've turned the map. Settings and About moved to a gear button top right; your
  presets are edited from **Edit presets…** at the end of the preset switch, bottom left.
- **Look at is gone: the Panorama does it all.** Pick a point and look round, the peaks named, with your map
  kept beside it.
- **The panorama shows the aerial photos alone:** no base maps to pick and no Layers switch under the view any
  more; trails, stops and webcams stay on the main map, the light of the hour still shows.
- **The layers have their own drawer:** a **Layers** tab on the right, above the Legend, opens every layer by name
  with a switch, grouped as before (Base map, Hiking trails, Weather, Getting there…); a heading says how many are
  on. Only one of Layers and Legend is open at a time. In your own presets, folders no longer have an icon: their names head the
  drawer's sections.
- **The filter chips show only while you search or filter:** they appear with the results (tap the search box or
  ☰ Walter) and go when the results close, leaving the map clear. With filters set, a **Filters · 3** pill says
  so: tap it to see the chips again, or × to clear them.
- **Walter has its own address: [heywalter.ch](https://heywalter.ch/).** The old one, dellambrogio.github.io/walter,
  now takes you there. What the browser kept for the old address (favourites, My Hikes, settings) doesn't come
  along: set them up again, or import My Hikes if you exported them.

## 0.7.12 (15 Dec 2026)

- **The legend stays closed until you open it:** it no longer opens by itself, for example when you turn on
  Clouds or Fog just after opening Walter on a phone.
- **Play the day's light with the map in view:** Play under the calendar now closes the calendar and the hours go
  on over the map; the hour shows on the calendar's icon, and opening the calendar again lets you pause.

## 0.7.11 (15 Dec 2026)

- **Clouds on the map:** a new layer in the Weather folder, in every preset, shows the forecast clouds for the
  hiking day's hour, drifting over the map. Where it rains or snows the clouds are darker, and the harder it falls
  the bigger and darker they get; a thunderstorm flashes now and then. With Animation on (Settings), tilt the map
  in 3D and the rain falls from those clouds to the ground, slightly slanted the way the clouds drift, more of it the
  harder it rains, and the snow drifts down onto the mountains. The clouds
  come in three layers at their forecast heights: low ones at their real base above the ground (the rain falls from
  there), lighter mid ones at about 4,000 m and thin high veils at about 9,000 m.
- **Weather symbols show the hiking day, not the night:** a symbol showed rain whenever a day had 1 mm or more,
  even if it all fell at night. Now it's MeteoSwiss's own symbol for the daytime, on the map and on the stages: sun,
  sun and clouds, clouds, rain (showers and thunderstorms too) or snow. Pick a time in the dock and the map's symbols
  show the forecast for that hour instead, as the Clouds layer does (for the next five days).
- **Picking an hour no longer turns on the shadows:** the hour under the calendar sets the weather layers' hour (fog,
  wind, clouds, the weather symbols); the sun's light and the mountains' shadows come only with **Shadow** in the base
  map folder, at that hour. Tap the hour picked again to go back to no time.
  It's MeteoSwiss's model forecast on a ~2 km grid, not radar; the legend says how heavy it gets and when.

## 0.7.10 (13 Dec 2026)

- **Picking a search result on a phone takes one tap:** with the keyboard up, the first tap on a hike or place in
  the results only put the keyboard away and the hike didn't open; now it opens, and the map flies to it.
- **Search results stay in their sheet on a phone:** with many places found (Brienz) and no hikes in the map area,
  the list ran out of the sheet over the dock; the places now scroll in their own part of it.
- **The bar above the dock stays on one line:** Edit's bar and a hike's or stage's small toolbar no longer grow a
  second line for a text ("Tap the map to add points", "Link copied"): where there's no room for it, the text is
  left out and the buttons keep their size.
- **More weather days to the side:** on a phone, the 7-day forecast in a hike's details now fades at the edge
  where more days are hidden, so you can tell there's more to scroll to.
- **A tap on the map no longer closes the hike on a phone:** with its details at half the screen, a tap on the map
  lowers them to the card to show the map, the hike still open; a second tap closes it.

## 0.7.9 (13 Dec 2026)

- **Shadow in the base map folder:** a Shadow tile beside Relief turns on the mountains' shadows and the light of
  the day, starting at 12:00 (change the hour under the calendar). Turn it off and the map is back to plain
  daylight; the Daylight button under the calendar is gone. The calendar's icon in the dock shows the hour under
  the day, and in the calendar the hour and the Play button sit between sunrise and sunset, now shown as icons.
- **About and Settings can always be closed on a phone:** they no longer fill the whole screen with their ×
  hidden under the status bar; they stay clear of the notch and the home bar, and the title and × stay in view while
  you scroll.

## 0.7.8 (13 Dec 2026)

- **Photos taken on the trail itself:** a stage's Photos now also has street-level photos from Mapillary, taken on
  the path and looking the way the stage goes, among the Wikimedia Commons ones from start to end. Hover one to see
  where it was taken and, as a wedge on the map, which way it looks. There are more in the valleys than up high.
- **See on the map where the photos are:** with a stage open, a small camera marks each of its photos on the map
  (Wikimedia Commons and Mapillary); click one to see that photo enlarged.

- **Send one of My Hikes to the swisstopo app:** on a phone, Export GPX now opens the share sheet with the hike's
  GPX file, so you can open it straight in the swisstopo app (or any other hiking app) and follow it there, offline
  maps included. Where the phone's browser can't share the file (Chrome on Android), it is downloaded as before: open
  it from your downloads with the swisstopo app.

## 0.7.7 (13 Dec 2026)

- **Your trains at a glance on a phone:** with a stage, a winter trail or one of My Hikes open and the panel pulled
  down to its small card, the card now also shows the connection there and the one back, each after an SBB logo,
  and on the same line the day in a few characters: the weather and temperatures, "in fog" and the snow depth with
  those layers on, a ski trail's wind. No need to open the panel to see them. The compass steps aside then, and
  the stage's or hike's buttons sit in the middle.
- **My Hikes' drawing tools are simpler:** Out and back is gone (Close the loop, Reverse and the others stay), and
  once the hike has a line the tip under the tools ("Drag a dot on the line…") no longer takes room; "Click the map
  to add points" still shows until then.
- **Picking a place in the search no longer hides the routes there:** the letters typed to find it are cleared, so the
  map shows every hike around the place, not only those whose name matched them. A peak's pin stays until you type
  again.

## 0.7.6 (13 Dec 2026)

- **The map moves more smoothly:** panning, turning and zooming the whole of Switzerland no longer stutters (twice
  the frame rate on a laptop), and turning the map is lighter on a phone.

## 0.7.5 (12 Dec 2026)

- **Portal is now called Panorama:** the view from a point, in the dock's App menu, as before; the base map and
  layers you picked for it are kept.
- **Easier to draw and change a hike in My Hikes:**
  - **Undo** now takes back whatever you did last: a point added, moved or removed, Reverse, even Clear. **Redo**
    puts it back; on a computer Ctrl+Z and Ctrl+Shift+Z do the same.
  - **Close the loop** brings the hike back to its start, and **Out and back** returns the same way.
  - A dot halfway along each part of the line: drag it to put a point there, between the two others, instead of
    only at the end.
  - On a phone, tapping a point no longer deletes it at once: it opens a small menu with **Remove point**. On a
    computer, right-click a point for the same menu (Alt+click still removes it straight away).
  - While you drag a point, the line follows it, dashed, with a dot where it will land on the trail; while the line
    is worked out again, the old one fades.
  - A line under the tools says how to draw: click the map to add points, drag a dot on the line to add one in
    between, right-click (or tap) a point to remove it.
  - **On streets** replaces the number of points in the hike's figures: how much of it is off the hiking trails.
- **Draw a hike from your door or the station:** in My Hikes a point can now go on any path or street, not only on
  a hiking trail: the line walks the streets near it to the trails, then keeps to the trails. A point stays where
  you put it on a trail too, instead of jumping to the next junction.
- **Search places, not only hikes:** type a town, a region or a mountain (Zermatt, Engadin, Säntis) in the search
  and a Places group lists the matches above the hikes, from swisstopo's names: municipalities, cantons and
  districts, villages, peaks and passes, valleys, landscapes and lakes. Pick one and the map goes there: a region
  whole, a peak or village close up with a red pin on it (until you clear the search). It works in the trails'
  search in winter too.
- **Walter has a logo:** a white W on red, its middle rising like a peak, in the browser tab and on the home screen.
  On Android you can now install Walter (Add to home screen), and on an iPhone its icon is the logo instead of a
  picture of the page.

## 0.7.4 (12 Dec 2026)

- **Panorama: the view from any point, in a panel:** open the dock's App menu and pick **Panorama**, then click the map.
  A panel opens onto the view from there at eye level, the aerial photos on the 3D mountains with the map's layers as
  you have them (trails, stops, webcams…), with the names of the peaks you can see, facing the one that stands out. Drag
  to look round (or use the arrow keys), scroll to look nearer. The map stays as it is, with a marker showing where
  you stand and which way you're facing; click elsewhere on the map, or drag the marker, to move there, still facing
  the same way. Under the view, pick its base map (Aerial looks best at eye level) and whether it shows the map's
  layers; it remembers your choice. A viewpoint's panel has **See the view from here**.
- **Public transport stops with symbols of their own:** a red square with a train for a station, yellow with a bus
  for a bus stop, blue with a tram, dark with a cabin, a chair or a funicular car for a lift, dark blue with a boat
  for a pier, in the colours of the trip's vehicles. Stations, lifts and piers show from further out, bus and tram
  stops as you zoom in. Hover a stop for its name and what serves it. The legend lists each symbol.
- **Toilets:** a new layer in Places, the public toilets from OpenStreetMap, saying when they're free, wheelchair
  accessible or have a changing table. It's in Hiking, Winter hiking, Cycling and Cross-country skiing.

## 0.7.3 (12 Dec 2026)

- **Webcams that open their own site look different:** a white dot with a green camera and a small ↗, beside the
  green dots of the webcams Walter shows itself. The legend calls them external and embedded.
- **About, Settings and Presets fit a phone's screen again:** they ran off its right edge.

## 0.7.2 (12 Dec 2026)

- **The Weather & views folder is now just Weather** in the dock.
- **Look at is in the App menu:** the view from a point is a tool, not a layer, so it's no longer a tile among the
  layers in the Weather folder, where it looked like a layer switched off. Open the dock's App menu (the last icon) and
  pick **Look at**; the App menu carries a dot while you're looking. In your own presets it's a switch under Actions.
- **Clearer forecast days in the calendar:** each day shows a short coloured bar for each forecast it has, always
  in the same place: yellow on the left for the weather, blue in the middle for the fog, violet on the right for
  the snow depth. Under the month a one-line legend gives each colour's icon and name (hover it for the days it
  covers). Hovering a day lists its forecasts.
  Under it the hours are one strip coloured like the day's light, the hour picked ringed, the sunrise and sunset
  above it, the hours' numbers under it, then Play, the hour picked and Daylight (the fog forecast's hours are no
  longer marked: the map legend says which hour the fog is for). Play waits for the map to draw each hour (its
  shadows, fog and wind) before going on to the next, and so does a route's Preview at each change of its light.
- **The scale in the legend:** the map's scale bar (e.g. "20 km") moved from the map's corner into the legend, under
  Scale. The legend (its handle on the right edge) is now always there, with only the scale when Fog and Wind are off.
- **Preview without the Animation's vehicles:** with Animation on in Settings, a route's Preview hides the trains,
  buses and hikers moving along the route while it plays its own, and they come back when you leave it.
- **Fog, wind and snow depth for 5 days:** the hiking day can be up to four days ahead with the sea of fog, the
  gusts and the model's snow depth on the map (they stopped at tomorrow). Today and tomorrow are from MeteoSwiss's
  ~1 km model as before; the 3 days after from its ~2 km one, a little blockier, and the legend says so. The
  calendar's fog and snow dots now mark the 5 days.
- **A bottom sheet on a phone:** an opened stage, ski trail, centre or hike shows as a card above the dock, with its
  name, length, time and climb, the map in view. Tap it or drag it up for the details at half the screen, drag
  again for the full height; a tap on the map lowers it again. It replaces the drawer at the right edge.
- **Search results at the bottom on a phone:** the list is a sheet above the dock (above the keyboard while you
  type), the map in view above it; drag it up for more, down to put it away.
- **One row of buttons on a phone:** the preset switch, a stage's buttons (or the drawing tools, no longer the whole
  width) and the compass and 3D, side by side above the dock; the scale bar rides above the open card.
- **Buttons a finger wide on a phone:** the dock shows as many groups as fit with each icon easy to tap (6 on most
  phones, more on a wider screen); the ones that don't fit are in one Layers popover at its end, each under its
  name. The search box, the filter chips, the preset switch, the compass
  and 3D are bigger on a touch screen too.
- **Filter chips that show there's more:** on a phone the chips' row fades at the edge while more chips are beyond it.
- **The welcome fits a phone:** its middle scrolls, the title and Skip / Done stay in view, in landscape too.
- **The screen stays on:** on a phone, it doesn't go off while a stage, a trail or a saved hike is open, to follow it
  on the trail.
- **Bigger weather days on a phone:** the details show 5 days, scrolling to the rest, the hiking day in view.
- **Fog and snow days in the calendar:** the hiking-day calendar marks the days the sea-of-fog forecast covers
  with a blue dot and those the snow-depth map covers with a violet one, beside the weather forecast's, now yellow.
  Each shows only in a preset with that layer.
- **The activity ring shows the fog, the shadows and the trees too:** while the fog map or the mountains' shadows are
  still being drawn, or the vegetation heights for a route under the trees are loading, the spinning ring by the dock
  says so ("Fog map", "Shadows", "Vegetation height"), as it does for downloads.
- **A map legend for the weather:** with Fog or Wind on, a Legend handle on the right edge slides in a drawer that
  says what the map's colours mean: under the fog and its top (the sea of fog in 3D), overcast, the gusts' bands in
  km/h, the day and hour, and the sources. It opens by itself on a day without a forecast, and steps away while a
  stage, trail or webcam is open. It replaces the notes above the dock, which covered the map.

## 0.7.1 (11 Dec 2026)

- **Clicking the map in a steep 3D view works again:** tilted far enough to see the sky, stages, huts, webcams
  and other map items couldn't be clicked or hovered.
- **Snow depth shows straight away:** the snow-depth model's colours appeared only once a hiking day was picked;
  now they show today's without one.
- **Winter trail numbers:** a winding winter hiking or snowshoe trail (e.g. at the Jaunpass) shows its number again.
- **Avalanches in Hiking too:** the avalanche bulletin is in Hiking's Weather & views, as it is in Winter hiking.
- **Ski trail count:** in Cross-country skiing the list's count says "… of 469 trails", no longer counting the
  sledge runs it doesn't show.
- **Drawing a hike:** the length, time and climb no longer stay greyed out after the line is routed.
- **Your saved hikes while drawing:** with My Hikes switched off, drawing or opening a hike shows your saved ones
  again.

## 0.7.0 (10 Dec 2026)

- **Preview the day:** a new button plays the whole day in 3D: the train there, the walk to the start, the hike with
  its lunch, the way home, the sun, light and mountain shadows at each hour. On a ride the camera follows the 3D
  train, bus or cable car from just behind, as in a driving game. Play, pause, 1–4× speed, or drag through the day; a
  link to it opens straight into the preview. On a phone it plays the hike alone, in 2D.
- **A stage's buttons in a mini dock:** the star, share, clone and Preview of a stage (share and Preview of a ski
  trail; edit, Preview, export, share and delete of a saved hike) are in a small bar above the dock, so the panel
  keeps its room for the details.
- **Details as a drawer on a phone:** an opened stage, trail, hike or centre leaves the map in view; the tab at the
  right edge slides its details in and out. The dock stays, and opening a dock group puts it in front.
- **Drawing has its own bar:** while drawing or editing a hike, Undo, Reverse, Clear and Save / Done are in a bar above
  the dock, and Escape leaves drawing.
- **The fog and wind notes stay in view** above the bars over the dock.
- **Animation off by default again:** the moving trains, buses, lifts, hikers and skiers start switched off; turn them
  on in Settings → Map → **Animation**.
- **Modes are now presets:** Hiking, Winter hiking, Cycling, Cross-country skiing and your own are called presets
  (the switch bottom left, ☰ → **Presets**). Your own presets, the one in use and links shared before still work.

## 0.5.2 (10 Dec 2026)

- **A route opened from a link closes again:** closing it (×, or Back on a phone) reloaded the page and opened it
  again.

## 0.5.1 (10 Dec 2026)

- **Easier to pick a ski trail:** a click (or a tap on a phone) just beside a cross-country ski trail or sledge run
  now opens it; a webcam, place or centre on a trail still opens itself.
- **On a phone, a tap opens only the panel:** tapping a webcam, place, centre or ski trail no longer leaves its tooltip
  over the map.
- **Moving trains, buses, lifts, hikers and skiers on a selected route (2D and 3D):** miniature SBB trains, yellow
  PostAuto buses, trams, cable cars, gondolas, chairlifts, funiculars, boats, hikers and cross-country skiers glide
  along the selected stage, its connections, My Hike or cross-country ski trail, at a steady size on screen when zoomed
  out and their real size zoomed in, as lit 3D models on the terrain and cables in 3D view. On by default; switch it
  off in Settings → Map → **Animation**.

## 0.5.0 (10 Dec 2026)

- **Softer fog and clouds in 3D:** the sea of fog and the cloud deck fade out over a few kilometres, with rounded
  edges, instead of breaking up into square holes and patches where the clouds clear.
- **Your calendar in the settings:** Google, Apple or Microsoft. Add to calendar then puts the day's plan straight
  in it: Google Calendar (as before), Apple Calendar (a calendar file it opens) or Outlook on the web.
- **Cross-country skiing** replaces Snow sports: the ski trails, with what a cross-country skier needs. The sledge
  runs are off for now; they'll come back in a mode of their own.
- **Wind and gusts** (MeteoSwiss forecast, today and tomorrow, 8 to 16 h): on the map, tinted by the gusts with
  arrows where it blows; in a ski trail's panel, hour by hour; and a **Wind** filter that keeps the trails whose
  gusts stay under 30, 50 or 70 km/h.
- **Cross-country centres:** about 130, where SchweizMobil's routes start or a centre is on the map. Click one for
  what's there (rental, food, toilets, parking), its ski trails, its SchweizMobil routes, webcam, snow, wind,
  weather and the train there and back.
- **Ski rental** on the map (about 60 shops and rentals).
- **A ski trail's SchweizMobil route:** its panel names the route it's on, links its page and shows whether it's
  open today, when the resort reports it.

## 0.4.4 (9 Dec 2026)

- **No more rectangles and stripes in 3D:** after the fog or the lifts had been shown, the 3D terrain could draw
  in squares in front of or behind each other, with stripes down the slopes; and a high cloud deck no longer
  ends in square holes, it fades out as it rises.
- **Snow sports shows the sledge runs from the start**, beside the ski trails (the list had only the ski trails);
  and Ski trails or Sledge runs turns that kind on on the map if it was off, instead of finding nothing.
- **Hovering a trail in the list** now leaves only that one bright on the map.
- **A trail's elevation profile** is as long as the trail (it was drawn a quarter too long).

## 0.4.3 (9 Dec 2026)

- **Fog and clouds in 3D look like clouds:** their edges follow soft, wavy cloud shapes instead of the
  forecast's 1 km grid, with a little shading inside; and they take about a third less memory on phones.

## 0.4.2 (9 Dec 2026)

- **Smooth fog and clouds in 3D:** the edges of the sea of fog and of the cloud deck fade out softly again,
  instead of showing as big square blocks when there's a lot of cloud, and they still use little memory.

## 0.4.1 (9 Dec 2026)

- **Fog in 3D on iPhones:** the cloud layer drew far too many shapes and could crash the browser on iOS; it
  now uses a fraction of the memory.
- **Avalanches:** a new layer in Weather & views colours Switzerland's warning regions by today's avalanche
  danger from the SLF's bulletin; hover a region for its level and avalanche problems (where and on which
  slopes), click it for the whole bulletin on SLF's site.

## 0.4.0 (9 Dec 2026)

- **Tickets ↗ at the connection you picked:** the SBB link opens the search at its departure time, there and
  back, no longer at Settings' "Leaving at" or the earliest time back.
- **A route or stage link pasted into an open tab** opens it (e.g. `#route=1&stage=1.05`), no longer closing
  the panel and putting the old address back.
- **The photo's pin follows Next and Prev:** with the pointer on the photos, the pin on the map moves to each
  photo as you browse.
- **Sunrise and sunset in the plan** show their time when you hover their label.
- **The light by the hour:** under the dock's calendar, one button per hour (coloured like its light) and ‹ ›
  for the hour before or after, instead of a slider; Daylight is still the plain map, and Play steps hour by hour.
- **The fog of the hour:** with the fog layer on, the hour you pick shows that hour's fog forecast (the hours it
  has are dotted); with none picked it stays at 10:00. With no hiking day picked, the fog is today's (it said
  "Invalid Date").
- **Overcast looks like clouds:** on the fog layer, overcast areas are a soft white-grey cloud cover, lighter and
  greyer in patches, with a frayed edge, no longer a flat dark grey box over Switzerland.
- **The clouds at their height in 3D:** where it's overcast, the fog layer also draws the top of the clouds (up
  to 4,000 m) as a grey see-through layer, with the summits above it coming out of it.
- **Boats and lifts on a stage:** where a stage takes a boat, a cable car, a rack railway or a bus (Neuchâtel →
  Murten across the lake, Diavolezza's cable car), that stretch is dashed on the map and in the elevation profile.
- **Above fog on overcast days:** the filter now keeps hikes whose summit is above the clouds, no longer
  leaving out every hike where it's overcast.
- **Many more webcams:** besides MeteoSwiss's weather cameras, the Webcams layer shows about 300 cameras of
  hotels, huts, lifts and resorts across Switzerland: hover one for its latest image, click to see it bigger;
  those we can't show open their own page.

## 0.3.1 (9 Dec 2026)

- **Fresher fog and snow depth:** the site checks every hour for MeteoSwiss's newest forecast (a new one
  comes every 3 hours), where it often missed them for half a day.
- **No closed trails:** sledge runs and ski trails that are closed or no longer used (e.g. an old course) are
  left out of the list and the map.
- **The hikes' count** is out of the hikes the mode can list: Hiking says "… of 976 hikes", no longer counting the
  snowshoe and winter trails.
- **No tooltip on the ski trails and sledge runs** you can open: hover shows a pointer, a click opens the trail's
  panel with all its facts.
- **Relief on Light and Winter:** the base map's faint shading and forests stay faint over the relief, no longer
  neon yellow and solid green.
- **Escape closes only the Add to calendar menu**, not the whole stage panel.
- **No change circle where you stay on board:** a bus or train that runs on under another number (e.g. bus 53
  becoming the 50) is drawn without a change there, as the panel says.

## 0.3.0 (7 Dec 2026)

- **Ski trails and sledge runs you can find and open** (Snow sports): about 470 cross-country ski trails and
  110 sledge runs, whole trails rather than map pieces, each with its length, time, ascent or descent, steepest
  slope, difficulty, classic or skating, lit or not. Filter them with chips like the hikes (and by distance from
  your station), list them, and open one for its elevation profile, weather, connections and day plan. More of
  them on the map too: 222 km more ski trails and 168 km more sledge runs.
- **Welcome on the first visit:** the start station, the departure time, the usual weekday and the lunch break,
  each working at once; Skip to set them later in Settings.
- **The light of an hour:** a time slider under the dock's calendar gives the map the sun of that time on the
  hiking day: the relief lit from where the sun stands, warm at sunrise and sunset, dark at night, the sky's
  colours in 3D. ▶ Play runs the day in about 10 s.
- **The mountains' shadows** for that sun, over the valleys and the lakes.
- **Sunrise and sunset in the Plan**, on the day's timeline.
- **The forest on the map** (Hiking trails, and the other modes' Terrain): Forest, Tree types (conifers to
  broadleaves) and Vegetation height.
- **Fewer, fuller sport modes:** Cycling (cycling, mountain bike and skating routes) and Snow sports
  (cross-country ski trails and sledge runs); a mode without hikes has no hike filters.
- **More places:** hotels, guest houses, camping, bike rental, swimming and sights.
- **Stage panel:** SchweizMobil ↗ and Tickets ↗ (each connection, the SBB logo) as clear buttons.
- **One look for every panel:** the same text sizes and colours throughout.
- **Settings → Your data → Stored data:** see what Walter keeps in this browser (its settings, one by one, and
  the size of My Hikes, the photos and the downloaded data).
- Fog and snow depth refreshed more often, when MeteoSwiss has a newer forecast.

## 0.2.0 (6 Dec 2026)

- **Fog:** the sea of fog for the hiking day from MeteoSwiss's model, today and tomorrow, following the slopes in
  2D and a white surface the summits rise out of in 3D; an **Above fog** filter keeps the hikes that top it.
- **Snow depth:** the snow measured at MeteoSwiss's stations, and the model's depth for the day under the
  trails; a **Snow** filter by depth.
- **Winter base map** (swisstopo's), and a winter trail's status today (open, closed, the resort's snow report).
- **Look at:** click where you'd stand and what you look at, and the map flies down to eye level there.
- **Favourites:** star a stage; starred ones stand out in the list and on the map, and a Favourites filter
  shows only them.
- **Add to calendar** from the Plan: the whole day as one event (Google Calendar, or a file for Outlook and Apple
  Calendar).
- **Toolbars** at the top of the stage and My Hikes panels: favourite, share, copy to My Hikes, add to calendar,
  export GPX, edit.
- **On a phone** the SBB links open the SBB Mobile app and the SchweizMobil links the SchweizMobil app.
- **Guardian dogs** and **Swiss Parks** on the map.
- **The dock in folders by category:** Weather & views, Getting there, Places, Accommodation. Your own modes are
  rearranged the same way (their names, icons and layers kept).
- **Length**, not Distance, for a hike's own length, so it isn't mixed up with the distance from the start
  station.
- A small spinning ring beside the dock while Walter waits for its own downloads.

## 0.1.0 (4 Dec 2026)

The first numbered version: About shows it with the build date.

- **Every SchweizMobil hiking stage** on a map of Switzerland, in 2D and 3D, with the snowshoe and winter hiking
  trails; search them by name and filter by length, time, ascent, fitness, technique, distance from your
  start station, public transport and the weather.
- **The stage panel:** the line, elevation profile, photos and description, a 7-day forecast, the connections
  there and back from your start station (with SBB links), and a Plan of the day with the lunch break.
- **The trip line:** the picked trains and buses drawn along the rails and roads.
- **The dock:** the hiking day's calendar, base maps, hikes by level, the weather, hiking trails with the
  cantons' closures and detours, public transport, lifts (a click opens their website or timetable), SAC and
  other mountain huts, places along the way (water, viewpoints, picnic, shelters), car sharing (book a Mobility
  car for the day) and webcams.
- **My Hikes:** draw your own hike on the trails, or copy a SchweizMobil stage, save it in this browser, export
  it as GPX, share it; export and import them all in Settings.
- **Modes:** Summer and Winter, and your own, copied from either, with their own dock, folders, icons and colours.
- **Settings:** start station and departure time, a usual hiking weekday, the lunch break; Delete my data.
- **Links** to everything: the map view, the layers, the stage or route and the filters are in the address.
- **On a phone:** a bottom sheet for the stage, a dock that fits small screens, the back gesture closes the
  panel, and it can be added to the home screen.
