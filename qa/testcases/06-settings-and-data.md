# 06 Settings and your data

All under Walter's logo: a menu, its pages as sheets on a phone and dialogs in a wide window, with ‹ back to the menu.

### SD-01 The settings and their pages
1. The logo → **Settings**; tap **Lunch break**, pick another.
2. **Appearance**: Dark, then White, then As your device.
3. Tap **‹**. Open **Data**, each of its three pages, with ‹ between them; then **About** and **Developer**.
4. Close it with its handle dragged down (×, or Escape, in a wide window); open a hike, open Settings and press Escape.

**Expected:** 1: back at Settings, which says the new one. 2: the whole page changes at once, nothing unreadable. 3: the same sheet and rows everywhere, nothing cut off at the sides. 4: it closes all of it, and what was picked is kept; Escape closes the settings only, not the hike behind.

### SD-02 Choose a start station
1. Settings → **Start station**; type `be`, then `bern`; pick **Bern**.
2. Look at the menu, the list of Hikes and Filters.

**Expected:** suggestions from two characters; the pick goes back to Settings, which says Bern. The menu says "from Bern"; each hike has its **travel** time; **Distance from Bern** is in the filters; plans have connections.

### SD-03 When you leave
1. Set **Leaving at** to 06:30, plan a hike.
2. Set **With** to No public transport, plan another one.

**Expected:** 1: the connections there start around 06:30. 2: the plan has no trains, and the hike a start time to pick.

### SD-15 Locate me
**Needs:** a browser that can fake a position (devtools → Sensors), Bern.
1. Settings → Start station → **Locate me**, allow the position; pick a station.
2. Press it again, then type in the search before the answer.
3. Refuse the position in the browser and press it again.

**Expected:** 1: the stations nearby, nearest first, each with how far it is; the one picked is the start station. The
request has the position to about 100 m only. 2: the search's results, not the nearby ones. 3: a line says Walter may not see where
you are and how to go on; the search works. The first visit's station step has the same button.

### SD-04 Remove the start station
1. Settings → Start station → **Remove**.

**Expected:** the travel times, the distance filter and the sort by the station go; Travel asks for a station.

### SD-05 The usual lunch
1. Set **Lunch break** to 60 min; plan a hike.
2. Reload and look at Settings.

**Expected:** the plan has an hour's lunch; no day is picked in Day. The lunch is kept. A
lunch picked in a plan holds only for that plan.

### SD-06 Export My Hikes
**Needs:** two saved hikes.
1. The logo → Data → **Your data** → **Export**.

**Expected:** `walter-my-hikes-YYYY-MM-DD.json` downloads with both hikes.

### SD-07 Import My Hikes
1. Reset (SD-09), then Data → Your data → **Import** the file from SD-06.
2. Import a JSON that isn't a Walter file.

**Expected:** it says that 2 hikes were imported into My Hikes, and they're on the map and in the list without a reload;
a wrong file: "Not a Walter My Hikes file".

### SD-08 What leaves the browser
1. With devtools' network tab open, set a start station and plan a hike, then one of My Hikes.

**Expected:** transport.opendata.ch gets only stations, the coordinates of the hike's start and end, the date and time (and
opentransportdata.swiss stop ids and times, for a picked connection); a saved hike's name and line are never sent.
Data → Your data → **Where it goes** says the same. On localhost nothing goes to gateway.umami.is.

### SD-09 Reset
**Needs:** a start station, a favourite, a saved hike, a plan, other layers than at first, and a link
open (e.g. `#stage=1.02`).
1. Data → Your data → **Reset Walter**, Cancel in the question; then again, OK.

**Expected:** it asks before deleting everything Walter keeps in this browser; Cancel changes nothing. OK: the page reloads without the old link (no
`stage=…`; the address then shows the current view, as always), the Welcome shows as on a first visit, and nothing is
left (but a **Count my visits** switched off stays off): no start station, favourite, saved hike or plan, the season's activity (Winter hiking from December to
February, else Hiking) with its first layers. Stored data has only what a first visit writes.

### SD-10 About and Data
1. The logo → **About**; tap the links.
2. **Data** → **Last updated**, then **Providers and credits**.

**Expected:** 1: the logo, the developers, the source code, the WhatsApp channel, the thanks for the inspiration and the version, with the day and
time it was built and the commit. 2: how old each is: weather, connections and
closures live, the forecast's run, webcams, stops, trails and places each with a day, then the data's version
("local bundle" locally). Each provider with what
it's used for and its credit (© swisstopo, © OpenStreetMap contributors…). The longest page scrolls to its end.

### SD-11 The first visit
**Needs:** a fresh profile (no Walter data in this browser, or after Reset).
1. Open Walter; pick **Cycling**, **Next**, a station, **Start**.
2. The logo → **Activity** → **Hiking**. Reload.
3. In another fresh profile, tap **Skip**.
4. In another, open a hike's link first (`#stage=1.02`), then Walter without one.

**Expected:** 1: **Welcome to Walter** with the activities; then **Where do you leave from?** with the station and public transport or not; the page is then Rides, with the travel times. 2: Hikes again; no
Welcome after the reload. 3: Walter in the season's activity. As the Welcome closes no hike (ride) opens and the map goes into 3D (**3D** is on): in 1 it goes to the region round the station, with at least one ride whole in view (wider when there's none close by, as for **Cross-country skiing** from Basel), in 3, without a station, it stays on all of Switzerland. Opened again without a link, it's the same. 4: the hike opens without the Welcome; it comes on the next plain visit.

### SD-16 The season's offer
1. In winter with Hiking on (in summer with Winter hiking), clear `walter.mobile.season` from the local storage and open the site.
2. Tap **×** in the notice. Reload.
3. Clear it again, reload and tap **Switch**.

**Expected:** 1: a notice offers the season's hiking ("It’s winter: see the winter hiking?"). 2: it doesn't come back. 3: the other activity, and no notice. Whoever picks an activity in the menu isn't asked.

### SD-12 See the stored data
**Needs:** a start station, a favourite and a saved hike.
1. Data → Your data → **Stored data: Show**.
2. Open `walter.origin`.
3. **Hide**.

**Expected:** 1: Walter's keys (`walter.…`, no other app's) in order, each with its size, and
the stores (`my-hikes`, `photos`, `cache`) with their entries and size. 2: the station as indented
JSON. 3: folded away.

### SD-13 Count my visits
**Needs:** Umami's website id in the build (`WEBSITE_ID` in `web/src/analytics/analytics.ts`).
1. Data → Your data: switch **Count my visits** off, reload, look again.
2. **Reset Walter**, OK, look again; then switch it on.
3. In a browser with Do Not Track on, look again.

**Expected:** on at first. 1: still off, and
`walter.analytics-off` is in Stored data. 2: still off after the Reset; switched on, the key is gone. 3: off, greyed out, saying that the browser asks sites not to track you.

### SD-14 Send feedback
1. With devtools' network tab open, load Walter, then the logo → **Send feedback**. Don't send anything.
2. Close it; go offline (devtools), open it again; go back online.
3. The same as 1 on a phone's width, and with the system's dark look.

**Expected:** 1: nothing goes to tally.so before it opens; then the form shows in it: What is it about? (four choices), Your
message (the only one required), Your email, Send feedback; its address has Walter's version and the activity,
nothing about the hike or the map. 2: it says
you're offline and that it needs a connection; back online, the form loads. 3: the form fits the width and is readable, dark text
on white.
