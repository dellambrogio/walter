# 06 Settings and your data

### SD-01 Open and close Settings
1. **☰ Walter** (left of the search box) → **Settings**. Close with **×**.
2. Open again, press Escape.
3. Open again, click outside the dialog.
4. Open again, pick another lunch break, scroll to the end and click **Save**; open once more.

**Expected:** all four close it, and the lunch break picked is kept; Escape closes only the dialog, not a stage panel behind it. The dialog is
opaque (nothing shows through, in dark mode too).

### SD-02 Choose a start station
1. Type `be` in **Search a station**, then `bern`.
2. Pick **Bern**.

**Expected:** suggestions from two characters; the pick shows as the current station with **Remove** and
**Leaving at 08:00**; the stage list reloads with the rough travel time (`about 1 h 30 away`); **Distance from <station>**
appears in the Filters drawer; stage panels show connections.

### SD-03 Departure time
1. Set **Leaving at** to 06:30, open a stage.

**Expected:** the connections there start around 06:30.

### SD-15 Locate me
**Needs:** a browser that can fake a position (devtools → Sensors), Bern.
1. In Settings, press **Locate me** beside the station search and allow the position; pick a station.
2. Press it again, then type in the search before the answer.
3. Refuse the position in the browser and press it again.

**Expected:** 1: the stations nearby, nearest first, each with how far it is; the one picked is the start station and the list closes. The
request has the position to about 100 m only. 2: the search's results, not the nearby ones. 3: a line says Walter may not see where
you are and how to go on; the search works. Welcome's first step has the same button.

### SD-04 Remove the start station
1. Click **Remove**.

**Expected:** distances, the station filter and connections go; panels show the start station hint.

### SD-05 Default lunch break
1. Set **Hiking day → Lunch break** to 60 with a stage panel open.

**Expected:** the open plan changes its lunch to 60 min and its finish time; the setting survives a reload. A
lunch picked in a plan holds only for that plan.

### SD-06 Export My Hikes
**Needs:** two saved hikes.
1. ☰ Walter → Data → User data → **Export…**.

**Expected:** `walter-my-hikes-YYYY-MM-DD.json` downloads with both hikes.

### SD-07 Import My Hikes
1. Reset (SD-09), then Data → User data → **Import…** the file from SD-06.
2. Import a JSON that isn't a Walter file.

**Expected:** "Imported 2 hikes into My Hikes." and they appear on the map and in the results without a reload;
a wrong file: "Not a Walter My Hikes file".

### SD-08 What leaves the browser
1. With devtools' network tab open, set a start station and open a stage, then one of My Hikes.

**Expected:** transport.opendata.ch gets only stations, the coordinates of the hike's start and end, the date and time (and
opentransportdata.swiss stop ids and times, for a picked connection); a saved hike's name, line and notes are never sent.
☰ Walter → Data → User data says the same. On localhost nothing goes to gateway.umami.is.

### SD-09 Reset
**Needs:** a start station, a favourite, a saved hike, your own activity in use with its layers changed, and a link
open (e.g. `#stage=1.02`).
1. ☰ Walter → Data → User data → **Reset** (at its end), Cancel; then again, OK.

**Expected:** "Delete everything Walter keeps in this browser (My Hikes, favourites, hiked marks, filter presets, settings, your own activities,
layers, cached photos) and start again?"; Cancel changes nothing. OK: the page reloads without the old link (no
`stage=…`; the address then shows the current view, as always), the Welcome shows as on a first visit, and nothing is
left (but a **Count my visits** switched off stays off): no start station, favourite, saved hike or own activity, the season's activity (Winter hiking from December to
February, else Hiking) with its default layers. Data → User data → Stored data shows only what a first visit writes:
`walter.version`, `walter.onboarding` while the Welcome is due, and the weather downloaded again in `cache`; `my-hikes`
and `photos` are empty. Settings has no Your data or Reset section.

### SD-10 About and Data
1. **☰ Walter** (left of the search box) → **About**, then close it.
2. ☰ Walter → **Data**; open and close each section.

**Expected:** 1: the developers, the source code, the WhatsApp channel, the thanks and, at the end, Version: the app's, with the day and
time it was built and the commit; nothing about the data. 2: three sections,
only the first open; a click or Enter on another opens it and closes the one open, on the open one closes it. **Last updated**: weather, connections and
closures live, the forecast's run (day and time), webcams, stops, trails and places each with a day, then the data's version
("local bundle" locally; on the site the Release's name and when it was published). **Providers and credits**: each with what
it's used for and its credit (© swisstopo, © OpenStreetMap contributors…), in a box that scrolls, and the link to their
details and licences. **User data**: what stays in this browser, what is sent, then My Hikes' Export… and Import…, Stored
data's Show and Reset. On a low window the dialog scrolls, its title and × staying on top.
On a phone, the Layers, Legend and My Hikes tabs are hidden while a dialog is open and back when it closes.

### SD-11 Welcome on the first visit
**Needs:** a fresh profile (no Walter data in this browser, or after Reset).
1. Open Walter.
2. Pick a start station, **Next**, a weekday and a lunch break; **Back** and **Next** again, then **Done**. Open Settings.
3. Reload.
4. In another fresh profile, open a stage link first (`#stage=1.02`), then Walter without one.
5. In a profile that used Walter before this version, open Walter.

**Expected:** 1: **Welcome to Walter** with the start station, Getting there (**Public transport** at first), Leaving at (once a station is picked, with public transport); **Next** slides the
picture along to **Your hiking day**: the usual day (**None** at first, "The calendar starts on tomorrow.", or a weekday) and the
lunch break. A click outside doesn't close it; Escape, **×** and **Skip** do, at both steps. 2: each choice
works at once (station distances, the hiking day moves to the weekday, back to tomorrow with **None**) and Settings shows the same. 3: no
Welcome again. 4: the stage opens without the Welcome; it comes on the next plain visit. 5: no Welcome.

### SD-12 See the stored data
**Needs:** a start station, a favourite and a saved hike.
1. ☰ Walter → Data → User data → **Stored data: Show**.
2. Open `walter.origin`.
3. **Hide**.

**Expected:** 1: Walter's localStorage keys (`walter.…`, no other app's) in order, each with its size, and
the IndexedDB stores (`my-hikes`, `photos`, `cache`) with their entries and size. 2: the station as indented
JSON. 3: Hide folds it away.

### SD-13 Count my visits
**Needs:** Umami's website id in the build (`WEBSITE_ID` in `app/src/analytics/analytics.ts`).
1. ☰ Walter → Data → User data.
2. Switch **Count my visits** off, reload, look again.
3. **Reset**, OK, look again; then switch it on.
4. In a browser with Do Not Track on, look again.

**Expected:** 1: the text says what's counted, by whom, and that it's without cookies; the switch is on. 2: still off, and
`walter.analytics-off` is in Stored data. 3: still off after the Reset; switched on, the key is gone. 4: off, greyed out, with
"Off: your browser asks sites not to track you."

### SD-14 Send feedback
1. With devtools' network tab open, load Walter, then **☰ Walter** → **Send feedback**. Don't send anything.
2. Close it with **×**; open it again and click outside it.
3. Go offline (devtools), open it again; go back online.
4. The same as 1 on a phone's width, and with the system's dark look.

**Expected:** 1: nothing goes to tally.so before the dialog opens; then the form shows in it: What is it about? (four choices), Your
message (the only one required), Your email, Send feedback; its address has Walter's version and the activity ("custom" for one of
your own), nothing about the hike or the map. Under it, where the answers go and Open in a new tab. 2: both close it. 3: it says
you're offline and that it needs a connection; back online, the form loads. 4: the form fits the width and is readable, dark text
on white; the dialog scrolls with its title and × on top.
