# 02 Stage panel

### SP-01 Open a stage from the map
1. Click a SchweizMobil stage line on the map.

**Expected:** the panel opens on the right without moving the map (desktop): eyebrow with the level colour,
`National route 1` and under it `Stage 3 of 20`, **SchweizMobil ↗** on the right, route name, `From → To`, Length, Time (tooltip with the time back),
Ascent ↑, Descent ↓; the stage is highlighted on the map.

### SP-02 Previous, next and whole route
**Needs:** a stage in the middle of a multi-stage route.
1. Click **← Stage N**, then **Stage N →**.
2. Click **Whole route**.

**Expected:** the buttons' tooltips name the neighbour's ends; each opens that stage and flies to it; **Whole
route** shows all its stages and fits the map to the route. A single-stage route (e.g. a winter trail) has no
such buttons. On a phone with the details at half, the stage or the route is in view above them, flat and in 3D
(regression: it was hidden behind them).

### SP-03 Elevation profile follows the map
1. Move the pointer along the elevation profile.
2. Move it off.

**Expected:** a marker moves along the stage on the map at the hovered distance and disappears on leaving.
On a phone with the details at half, the map moves for the marker to stay in view above them (regression: it was
hidden behind them).

### SP-04 Description
**Needs:** a bundle with MySwitzerland data.
1. Open a SchweizMobil national route stage.

**Expected:** a description under the stats, credited "Text: SchweizMobil · MySwitzerland ↗"; stages without
one show none.

### SP-05 Weather
1. Open a stage.
2. Pick a hiking day in the dock.
3. In its Weather, click the field; press Escape. Open it again and click outside it.

**Expected:** 1: Weather is a drop-down field with today's forecast: the day, its symbol, highest and lowest temperature, rain. 2: the
hiking day's instead. 3: the next 7 days pulled down under it, a line each, in columns, the hiking day highlighted; Escape and a
click outside close the list only, not the panel. A hiking day past the forecast says "no forecast".

### SP-35 Escape with a list open beside a drawer
1. Open a stage, then the **Layers** drawer. In the stage's Weather, click the field; press Escape three times.
2. The same with the **Legend** and the **My Hikes** drawer.

**Expected:** each Escape closes one thing: the list first (regression: the drawer closed and the list stayed), then the drawer, then
the stage.

### SP-33 The weather hour by hour
**Needs:** today's local forecast in the bundle (`just forecast`); a phone too, or device mode at 360 px.
1. Open `#activity=hiking&stage=1.05`; in its Weather, click **Hour by hour**.
2. Click the field above it and pick another day, then **Hour by hour** again, and once more.
3. Go to the next stage. Open a saved hike and a cross-country trail.
4. With no time picked in the dock look at the table's first row; then pick 14:00 on another day.
5. Rename `data/processed/static/forecast` for a moment, clear the site's data and reload the stage; then name it back.

**Expected:** 1: today's hours from the present one to 19:00: a symbol, the temperature at the stage's lowest and highest
point (colder up there), rain, its chance, sunshine and gusts, the freezing level over them. 2: the day picked is the
hiking day and its hours show, 06:00 to 19:00; the button folds them, then unfolds them. 3: still unfolded, with that hike's own
heights (one temperature where it's about flat). 4: the first row, **Day**, is highlighted: from 8:00 to 18:00, the mean temperature, the rain (the same as in the day's field) and sunshine in all, the highest chance and gust;
with the time, 14:00's row is instead. 5: the field and its 7 days are there, without Hour by hour. On a phone the table fits,
nothing cut off.

### SP-06 No start station
**Needs:** no start station.
1. Open a stage.
2. Click **Choose start station**.

**Expected:** "🚆 Public transport" with the hint instead of the Plan; the button opens Settings.

### SP-07 The plan and its connections
**Needs:** a start station.
1. Open a stage near a station.
2. Wait for the timetable.
3. Click the trip there (grey with a red bar, **▾**) in the Plan; then **Later ›**. Press Escape.
4. Click the trip back, at the end of the plan.
5. On a stage a short ride away (Interlaken Ost → Via Alpina stage 11), look at both trips.

**Expected:** no Connections section, and each trip has its times in a drop-down field (`08:02 → 09:15 ⌄`) and **Ticket ↗** with the SBB logo beside it (sbb.ch with the stops and date, on a phone the SBB Mobile app, see SP-17): **Plan** is for the hiking day (else next Saturday), with the lunch break and a day plan: trip
there, hike with lunch halfway, trip back. 3: the connections there drop down under the trip (`08:02 → 09:15`, `1 h 13 · 1 change`), the
first picked, then its legs; Later adds the next ones; Escape closes the list, not the panel. 4: the list opens upwards, whole or scrolling; the plan and the panel get no taller. 5: still
readable and easy to tap, the red bar as long as the ride.

### SP-34 The weather in the plan
**Needs:** a start station; today's local forecast in the bundle (`just forecast`).
1. Open a stage near a station, pick tomorrow as the hiking day and look at **Plan**.
2. Hover an hour's forecast. Pick a later connection there.
3. Pick a day more than 9 days ahead.
4. Pick tomorrow again and click the coloured stripe at the hike's right edge (on a phone, tap it); open another stage; click the stripe again.

**Expected:** 1: the trips, the hike, lunch and the time to spare are all the same grey; the hike's left side is the colour of its line on the map (a stage's green, winter's pink; a saved hike's magenta, a ski trail's turquoise, a sledge run's brown); beside the hike and the time to spare, each hour's symbol, the temperature at the hike's highest and lowest
point, and the rain when there's some; the hike's right edge is coloured by the hour: yellow when sunny (paler when partly), blue when cloudy, grey with rain or snow; none beside the trips; the same values as in Weather's **Hour by hour**. 2: its chance of rain,
sunshine and gusts too; the forecast's hours move with the hike. 3: the plan without weather, only sunrise and sunset
in the column. 4: the whole hike box fills with a gradient of its hours' weather, in the stripe's colours but softer, each hour beside its own, the texts readable (light and dark) and lunch still grey and
clickable; the next stage's is filled too; the second click makes it grey again.

### SP-08 Pick another connection
1. In the Plan click the trip there, pick a later connection.
2. Click the trip back, pick another one.

**Expected:** the list closes and the plan moves; the ways back are searched again from the new finish time. A way back that leaves
before the hiking time is up shows "The way back leaves … before the official hiking time is up."

### SP-09 The plan's day and lunch
1. Pick another hiking day in the dock's calendar.
2. In the plan click the grey **Lunch** box (anywhere on it), pick another length; then **No lunch**, then a length again.

**Expected:** the plan has no date field of its own: it follows the hiking day (connections and plan for the new
day); a new lunch break moves the finish and the way back; without one a slim "No lunch" stays in the hike, to add it back.

### SP-10 No connection
1. Open a stage far from any stop (or block transport.opendata.ch in devtools).

**Expected:** "No stop near the start/end" (none within 10 km; a far one is offered, SP-32) or "No connection there that morning"; when the request
fails: the Plan says so, with **Try again**.

### SP-11 Trip line on the map
**Needs:** a build with the OJP key.
1. Open a stage with connections; look at the map around the stops.
2. Pick another connection.

**Expected:** the picked connections are drawn along rails and roads: trains and metro red (`#eb0000`) and white striped, buses yellow (`#ffcc00`) and white striped, boats blue (`#2471b8`) and white striped, lifts black and white striped, trams blue (`#0072ce`) and funiculars near black (`#1d2a3a`), white striped, a white
circle ringed in teal at each change, and none where you stay on board (ViaJacobi stage 11 from Bern on a Saturday, the 15:47 return:
bus 53 runs on as the 50 at Blumenstein, Dorf, so the only circle is at Thun); the line changes with the pick and
leaves the map with the panel. Without the key, no line and no error.

### SP-12 Photos on the map
1. Open `#stage=1.11` (Via Alpina, Grindelwald → Lauterbrunnen) and look along the stage's line on the map.
2. Click one of the camera icons (white on a black disc); step through with ‹ and ›.
3. Close the photo. Zoom out two steps with −, then on until the whole Bernese Oberland shows, then back in.
4. Close the stage.

**Expected:** the panel has no Photos section (regression: it once ended with one, folded, holding a carousel).
Once the photos are found, each one with a place (Wikimedia Commons, Mapillary) has a camera icon on the map where
it was taken; clicking one opens that photo enlarged and credited, the others a step away, and the stage stays
selected (the click picks nothing under the icon). The photo covers the whole window, also on a phone (regression: the
filters and the drawers' tabs were on top of it). The icons never overlap: a photo whose icon would touch one
already shown has no icon, and none carries a number; zooming out leaves fewer icons, zooming back in brings the
hidden ones back, zoomed out (below ~13) the icons are smaller, and further out (below ~11) there are none. Closing the stage takes the icons away.

### SP-13 Share a stage
1. Click the share icon in the stage's mini dock, just below its panel (desktop).
2. Paste the clipboard into a new tab.

**Expected:** "Link copied"; the link opens the same stage, filters, map view and layers. Before it, the text: the name, km · time · ascent · descent (**Snowshoe** or
**Winter hiking** first for a winter trail), the hiking day with its weather and snow, and the warning if the panel has one.
The **SchweizMobil ↗** button (red logo), at the panel's top, right of the route and the stage's number, whole at 360 px too, opens the stage on schweizmobil.ch.

### SP-14 Close
1. Click **×** (Close details).
2. Open a stage again and press Escape.

**Expected:** both close the panel and drop `stage=` from the URL.

### SP-15 Stage fails to load
1. Open `#stage=999.99`.

**Expected:** the panel says "Could not load the stage (…)"; on a phone its summary card says it, without opening it
(regression: the card was blank).

### SP-16 A trail only a lift reaches
**Needs:** a start station (e.g. Bern).
1. Open `#stage=S69197.00` (Percorso Mornera, snowshoe: it starts at the top of the Monte Carasso–Mornera cable
   car, which isn't in the timetable).

**Expected:** the Plan's trips go to the bus stop by the cable car's valley station (Monte Carasso) and back from it,
with "🚡 To the start, the lift … " and "🚡 From the end, the lift …" under the timeline (Monte Carasso-Mornera, about 11 min with the wait, not in the timetable) and its
website; the plan starts the hike after the ride. On the map the trip line goes on from the bus stop, dotted in dark teal to the
valley station (only ~190 m: zoom in on Monte Carasso), then up to the trail black and white striped, as wide as the rest, with white cabin dots ringed in teal
(the cable car; trains red/white striped, buses yellow/white striped; with Animate map on, moving cabins in place of the dots). Not "No stop near the start", nor a far stop.


### SP-17 SBB links fill in the search (regression)
**Needs:** a start station (e.g. Bern), on a computer and on a phone.
1. Open a stage and wait for the connections.
2. In the Plan click **Ticket ↗** on the trip there, then on the trip back.

**Expected:** sbb.ch opens with From and To filled in (the start station and the stop by the trail end, and the
other way round), the hiking day, the time of the picked connection's departure, there and back (without one
picked, the searched time), and lists connections. It must not open sbb.ch's home page with an empty From/To: that was the bug with
the old `stops=[{"value":…}]` links.
On a phone (touch screen) **Ticket ↗** opens the SBB Mobile app on the same search instead (with "Open supported
links" on for it; else app.sbbmobile.ch's page, whose "open in app" does it).

### SP-18 schweizmobil.ch link opens the SchweizMobil app (regression)
**Needs:** a phone with the SchweizMobil app, and "Open supported links" on for it (Android: App info → Open by
default).
1. Open a summer stage (e.g. `#stage=1.03`, Via Alpina, Weisstannen – Elm) and tap **SchweizMobil ↗**, at the panel's top.

**Expected:** the app opens on the route with that stage picked (03 Weisstannen → Elm). The link is
`schweizmobil.ch/en/hiking-in-switzerland/route-1/stage-3`; it must not be a `/de/wanderland/...` one, which an
app without German hands back to the browser. On a computer it opens the stage's English page on schweizmobil.ch.

### SP-19 The toolbar and Add to calendar
**Needs:** a start station (e.g. Zürich HB), on a computer and on a phone.
1. Open `#stage=1.03` (Via Alpina, Weisstannen – Elm) and scroll the panel down to the bottom.
2. Right of the Plan's title, tap **Add to calendar** (Google Calendar, the first time).
3. In Settings, set Your calendar to **Apple**; tap **Add to calendar** again and open the file. Then **Outlook**.
4. Remove the start station in Settings and open the stage again.

**Expected:** the panel's toolbar (just its ×) stays at the top as the panel scrolls, nothing shows through it; star,
Hiked, Flyover and Share, in this order, only Flyover's icon moving, are in the mini dock just below the panel (on a phone above the layer dock, the details a bottom sheet above it, PH-05). Add to calendar goes straight to the calendar chosen in
Settings, no menu (its tooltip names it): Google Calendar's add-event page in a new tab (the Calendar app on
Android), for Apple a calendar file (.ics) that opens in the calendar app (on Android: Chrome's Open, then Calendar),
Outlook on the web's; each one event from leaving the station to back there, the trips' legs and the hike in its
notes, and under each trip its two ticket links: "Ticket in the SBB app" (on a phone it opens the app on that connection's search) and
"Ticket on sbb.ch", with the stops, the day and the picked connection's departure filled in. **Add to calendar** (a calendar page with the day) is only on the Plan's title row, not in the mini dock, and the Plan ends without a timetable credit (it's in the Data dialog);
it's greyed out while the connections load; without a start station there's no Plan, so no button either.

### SP-20 A winter trail's status
Needs: winter (December to April), network to schweizmobil.ch.
1. In Winter hiking, open the snowshoe trail **121** (Jaunpass Trail, `#activity=winter-hiking&stage=S68997.00`), then **140**
   (Wetterhorn Trail), then a cantonal trail (no number in the eyebrow).

**Expected:** under the eyebrow a line with a dot: green **Open today**, red **Closed today**, or grey **No status
today** / **No live snow report**, as SchweizMobil's app shows it; while the resort reports, **Snow report ↗**
opens its page on snow.myswitzerland.com. A cantonal trail and a summer stage show no such line. Offline, no line
and nothing breaks.

### SP-21 The stage's stops
1. Open `#stage=1.03`, then a loop (start and end the same, e.g. the Jaunpass Trail).
2. Click each stop's 🚏.
3. Remove the start station in Settings and open the stage again.

**Expected:** under the stats, a button per end: 🚏 **Start** (or **End**) with the stop's name and the walk to the
trail ("4 min walk", along the paths, SP-31; with a lift, its name and the time with the ride); a loop has one, **Start and end**. The map
shows a pin at each stop and a dotted line to its trail end; a click flies the map to the stop and its trail end.
Without a start station the buttons are still there (only the connections need it). Only one button per end, however
long the panel stays open (regression: they once piled up by the hundreds). On a phone with the details at half, the
stop and its trail end are in view above them (regression: they were hidden behind them).

### SP-22 Sunrise and sunset in the plan
**Needs:** a start station.
1. Pick a winter hiking day in the dock's calendar (e.g. a Saturday in December), open a stage of 4 h or more near a
   station and wait for the plan.
2. Hover the sun marks in the column on the right of the timeline.
3. In Settings set Leaving at to an hour before sunrise (e.g. 06:30 in winter), open a short stage (1–2 h) and
   wait for the plan. (The timetable only answers for the next months: pick days within them.)

**Expected:** the day plan's timeline has **☀↑** (sunrise) and/or **☀↓** (sunset) with its time, the text as big and in the same colour as the weather's, the symbol a little bigger, in the
column on the right, with the weather, no line across the blocks, only where it falls within the hours shown (a December day plan that ends after ~16:45 shows the sunset; a plan that starts
before sunrise shows the sunrise; one that ends before sunset shows no sunset); hovering one says which
it is. In an hour with rain both show, side by side. The times are the trail's (sunset a few minutes later
in Geneva than in the Engadin), not a fixed hour.

### SP-23 Legs not walked
**Needs:** a static bundle exported with the legs (`just export-static`).
1. Open Trans Swiss Trail stage 7, Neuchâtel → Murten (`#route=2&stage=2.07`), and zoom to Lake Neuchâtel.
2. Open Bernina-Tour stage 3 (Diavolezza → Pontresina, `#route=53&stage=53.03`), then ViaGottardo Luzern →
   Altdorf (`#route=7&stage=7.07`).
3. Open a stage without a boat or lift (e.g. `#route=1&stage=1.05`), and the Sentiero del Monte Generoso loop
   (`#route=635&stage=635.00`).

**Expected:** the boat across Lake Neuchâtel (the first ~7 km) is dashed white over the selected stage's line, the
walk after it solid; in the elevation profile that stretch is a thin dashed line with no fill, the walk filled as
usual, the km axis unchanged. Diavolezza's cable car (the first ~3.5 km) and Luzern → Altdorf's boat (nearly all of
it) the same. The plain stage and the Monte Generoso loop (it only crosses the rack railway) have nothing dashed.

### SP-24 Open a stage from a steep 3D view (regression)
**Needs:** a desktop window.
1. Open `#lvl=local,regional,national&map=13.65/47.04076/8.90237/-13/73&base=aerial&3d=1&activity=hiking` (3D,
   tilted 73°, the sky showing at the top).
2. Hover, then click, the orange regional route 55 / 29 line in the valley near the bottom (Pragelpass).
3. Tilt the map to the maximum and click another stage line.

**Expected:** hovering shows the stage's tooltip and a pointer; the click opens its panel (Pragelpass-Weg). Before
the fix, nothing on the map could be clicked or hovered once the top of the screen showed sky (a MapLibre bug,
patched in `app/vite.config.ts`).

### SP-25 Street-level photos on the trail (Mapillary)
**Needs:** a build with the Mapillary token (`.secrets/mapillary.access.token` locally, the `MAPILLARY_TOKEN`
secret on the site).
1. Open `#stage=84.07` (Rapperswil SG → Stäfa).
2. Click the camera icons along the stage on the map until a photo credited `<user> · CC BY-SA 4.0 ·` and
   Mapillary's logo opens.
3. Click the logo.

**Expected:** besides the Commons photos' icons, a few on the trail itself (at most 12, one per stretch) open
street-level photos. The link opens the photo in Mapillary's viewer. A stage with no Mapillary photos, or Mapillary
not reachable, shows the other photos' icons as before.

### SP-26 Fold a stage to its summary card, and open the next one the same way
**Needs:** a computer (a window wider than 720 px), then a phone (or device mode).
1. In a fresh browser, open a stage (e.g. `#stage=1.11`).
2. Click the **up arrow** (fold) at the top right of the panel, then the **down arrow**, then the grip at its top; open it again, scroll the
   details, and click the grip at the bottom.
3. Open another stage (**Stage N →**, or one on the map); reload the page.
4. Click the summary card; open another stage.
5. On a phone: open a stage, drag the sheet to the full height; open another stage.

**Expected:** on a computer the stage opens whole, with a grip at its top, the fold arrow and × in one pill at its top right (the × closes it). The
arrow, the grip and the one at the bottom (always in view while the details scroll; none on the card or a phone) fold it to its
summary card, as on a phone: the route's name and stage, km · time · ascent · from → to and the
picked connections, the stage still highlighted. The next stage, and the stage after a reload, open folded too;
a click on the card, the **down arrow** or the grip opens it whole, and from then on stages open whole. On a phone the next stage
opens at the full height too; the computer and the phone keep their heights apart.

### SP-27 A forecast day clicked becomes the hiking day (regression)
1. Open a stage (e.g. `#stage=1.05`); in its Weather, open the drop-down field and click a day other than the highlighted one (or any day, with
   none picked in the dock).
2. Do the same in a trail's, a saved hike's and a centre's Weather.

**Expected:** the list closes, the field shows the day clicked, which becomes the hiking day (highlighted in the list): the dock's calendar shows it, the Plan
Overview's connections and the weather layers follow it, as when it's picked in the calendar. A day hovered (not the
highlighted one) is shaded; its tooltip reads "Make <day> the hiking day".

### SP-28 The panel and the results fill the height (regression)
**Needs:** a computer, a window at least 1180 px wide.
1. Open a stage (e.g. `#stage=1.11`); turn the map (right-drag).
2. Open the results (the lens in the search box).
3. Make the window narrower than 1230 px, then about 900 px (the panel now over the dock's right end).

**Expected:** the panel and its mini dock fill the window from top to bottom, with the same small gap at both ends (no
empty strip below the mini dock); the dock, and the map buttons (3D, North up, zoom) bottom right on the window's edge, stay clear of it. The
results, when there are enough to fill them, reach the same bottom edge on the left. In the narrower window the
results, the panel and its mini dock stop above the dock, nothing overlapping.

### SP-29 The timetable can't be reached (regression)
**Needs:** a start station; a way to block `transport.opendata.ch` (the browser's developer tools, request blocking).
1. Block it, open a stage and look at **Plan**.
2. Open Settings and search a station, e.g. "Thun".
3. Unblock it and click **Try again** in both.
4. Search a station that doesn't exist, e.g. "Qqxxzz".
5. Remove the start station, block the service again and open `#activity=hiking&stage=1.03` in a new tab; look under the stats, then unblock it and
   click **Try again**. The same, in another new tab, with `#hike=7.9218,46.6058/7.9614,46.585&name=Wengen`.

**Expected:** Plan and the search both say "The timetable service can't be reached right now.", with **Try again** and no
technical error; the rest of the panel stays. Once unblocked, Try again brings the plan and the stations. The made-up
name gets "No station called “Qqxxzz”…" instead. 5: "Could not load the stops." with **Try again** in the stops' place (regression:
nothing was there), and Try again brings the stops.

### SP-30 Swap a stage's start and end
**Needs:** a start station in Settings; a phone too, or device mode at 360 px.
1. Open `#activity=hiking&stage=1.11` (Grindelwald → Lauterbrunnen), unfold its details, and note its time, ascent, descent and stops.
2. Click the arrows beside the start and end (**Swap start and end**).
3. Reload the page. Click **Flyover**, then leave it.
4. Click the arrows again (they show pressed) to swap back; then once more, and open the next stage (**Stage 12 →**).

**Expected:** 2: "Lauterbrunnen → Grindelwald"; ascent and descent trade places, the time is the one for that way, the elevation profile
is mirrored, S and E trade places on the map, the stops too, and the connections go to Lauterbrunnen and come back from Grindelwald; the map doesn't
move; the link has `rev=1`. 3: still swapped; it starts in Lauterbrunnen. 4: as at first, `rev` gone; stage 12
opens its usual way round.

### SP-31 The walk from the stop follows the paths (regression)
**Needs:** a start station in Settings for step 3.
1. Open `#activity=hiking&stage=30.08` (Poschiavo → San Romerio) and in the list under the **End** stop's field read
   the walk to Brusio, Selvaplana; pick it.
2. Click **Swap start and end** and read it again, now on the **Start** button.
3. Look at the plan.

**Expected:** 1: about 2 h down (regression: 14 min, the straight line's). 2: longer, about 3 h, as it's
uphill. 3: the hike starts that long after the arrival.

### SP-32 Choose the stop at each end
**Needs:** a start station in Settings; a phone too, or device mode at 360 px.
1. Open `#activity=hiking&stage=30.08`. Click the **End** stop's field (⌄), pick another; look at the map and the Plan.
2. Reload the page. Click **Swap start and end**, then swap back.
3. Open a loop (e.g. the Jaunpass Trail) and pick another stop.
4. Open `#activity=hiking&stage=75.06` (it starts at Skihaus Hochwang, no stop near).
5. In My Hikes draw a hike, pick another stop at its start, save it, close it and open it again.
6. ☰ Walter → **Data** → **User data** → **Export…**; **Import…** the file in another browser and open the stage of step 1.

**Expected:** 1: up to five stops, each with its walk along the paths, the quickest first and picked at first; the new one shows on
the button, its pin on the map, the way back leaves from it and the plan has its walk. 2: still picked, and at the start once
swapped. 3: one button, **Start and end**, and both ways use the stop picked. 4: a stop all the same, "far: … km away". 5: the pick
is kept. 6: it came along. The list drops down under
its field, over the rest of the panel, whole or scrolling (regression: it was hidden), and closes once one is picked, on Escape or a click outside; on a phone too nothing is cut off.

### SP-36 The warning when the day isn't right for the hike
**Needs:** a fresh snow forecast (`just snow`), in winter; Bern as the start station; a phone too, or device mode at 375 px.
1. With the Snow layer off, set the hiking day to tomorrow and open `#activity=hiking&stage=1.11` (over Kleine Scheidegg). Read the top of the panel.
2. Compare it with the Plan: the hike's end and sunset. Pick a later connection there.
3. Fold the panel; on a phone, look at the card as it opens.
4. Open a low, short hike without snow, then a trail in Winter hiking that ends well before sunset.

**Expected:** 1: a box above the route's name, "Take care on …" from 10 cm of snow, "Not advised on …" from 30 cm, with the depth
(the most on the whole way, the pass's too). 2: with an end after sunset, or less than 1 h before it, a line says by how much, and it
follows the connection picked. 3: the same in one line. 4: no warning, but a grey line with what was checked (closures, avalanche danger, snow); the winter trail's snow is in it.

### SP-42 No snow of the slope above on a valley trail
**Needs:** a fresh snow forecast (`just snow`), in winter, with snow on the slopes over the Walensee and none at the lake.
1. Open Walenstadt → Quinten (route 934) in Hiking, for tomorrow and for 3 days ahead.
2. Open Via Alpina stage 11 for the same days.

**Expected:** 1: no warning of deep snow. 2: Not advised, with the depth and on how much of the way there are 30 cm or more.
(Regression: a model cell of the slope above gave the lakeside trail 94 cm.)

### SP-37 The day's warning: an earlier train
**Needs:** a fresh snow forecast (`just snow`), in winter; Bern as the start station; the hiking day tomorrow.
1. Open a hike of 5–7 h without deep snow that ends after sunset or shortly before it; click **Leave at … instead** in the box at the top.
2. Pick the first connection there again in the Plan.
3. Open a hike of over 9 h in December.

**Expected:** 1: the Plan moves to that connection, the way back too, and the line about sunset goes (or says less). 2: the first
connection brings the warning and its offer back. 3: no earlier connection, and how long a hike would fit.

### SP-38 The day's warning: closed trails
**Needs:** Bern as the start station; the hiking day tomorrow.
1. With **Closures & detours** on, find a hike running along a closed trail (red on the map) and open it. Read the box at the top.
2. Click the closure in the box: one with an arrow before it (the canton gives a description or a link). If it has none, open another hike along a closed trail.
3. Open a hike that only crosses a closed trail.

**Expected:** 1: "Trail closed" with the place, why and until when, Not advised (Take care with a detour); no train offered.
2: the click unfolds the canton's words or links, the hike stays open (a closure without either is plain text, with nothing to unfold). 3: nothing for the one crossed.

### SP-39 The day's warning: avalanche danger
**Needs:** in winter, a region at avalanche danger level 3 or more.
1. With **Avalanche danger** on, open a snowshoe trail in that region that goes above the height in the region's tooltip. Click the avalanche line in the box at the top.
2. Open a low valley walk in the same region.
3. Open the snowshoe trail again and set the hiking day to 3 days ahead.

**Expected:** 1: "Avalanche danger 3" (or more) with the region and the height; Not advised from level 4; the click unfolds the problems and the SLF's link.
2: nothing for the valley walk below level 5. 3: no warning for the later day: avalanche danger is under **Not checked**.

### SP-40 The day's warning on one of My Hikes
**Needs:** a fresh snow forecast (`just snow`), in winter; a hike in My Hikes that goes over a snowy pass (draw one with **+ New hike** if there's none).
1. Set the hiking day to tomorrow and open that hike.

**Expected:** the box is at the top of it too, with the snow's depth on the way.

### SP-41 What couldn't be checked for the day
**Needs:** a browser whose tools can block a request.
1. Block `api3.geo.admin.ch` in the browser's tools, reload and open a hike.
2. Unblock it, reload and set the hiking day to 7 days ahead; open a hike in Hiking, then fold its panel. Look at the list sorted by **Best for this day** too.

**Expected:** 1: **Not checked** names the closures and why. 2: no "no snow" or the like: **Not checked** names the snow and the avalanche danger,
the folded card too, and a line over the list says the same once.
