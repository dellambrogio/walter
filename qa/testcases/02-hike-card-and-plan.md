# 02 A hike's card and its Plan

A hike opens in a card: at the bottom of a phone's map (its button **Details**, or its handle pulled up, shows the whole of it), in the column on the left in a wide window (whole from the start). Its button, **Choose a day**, or **Plan for** the day selected,
opens the page **Plan**: four steps, Where, Day, Travel and Go?, under a summary with the day as a strip. Only the steps' tabs and **Back** and **Next**, always in view at the bottom, go from one to another, and a hike picked in Where, which goes on to Day, or to Travel with a day selected. Rides and ski trails have the same card and the same steps.

### SP-01 Open a hike from the map
1. Click a hike's line on the map.
2. Look at the whole card (on a phone tap **Details**).

**Expected:** its card has the route and its stage ("Via Alpina, stage 11 of 20"), from → to, then walking, long, up and down; **Choose a day** (**Plan for** the day, with one selected); Fly along it and Share; whole also Mark as hiked, Add to favourites, what's closed on
the way today, Profile, The way, Good to know (Technique, Fitness, Closures) and SchweizMobil ↗. The hike stands out on the map. No weather and no trains in it: they're in the plan.

### SP-03 The profile follows the map
1. In a hike's whole card move the pointer along the profile (on a phone, a finger).
2. Move it off.

**Expected:** a marker moves along the hike on the map at that distance and disappears on leaving.

### SP-04 The way in words
1. Open `#activity=hiking&stage=1.11`, whole; then a cantonal winter trail.

**Expected:** **The way** describes it, credited "Text: SchweizMobil", with MySwitzerland ↗ at the end of the card; a hike without a text has no such part.

### SP-06 No start station
**Needs:** no start station.
1. With no day selected, open a hike, **Choose a day**, pick one.
2. In Travel tap **Choose start station**, pick one, close the settings.

**Expected:** "🚆 Public transport" with why a station is needed; the button opens the settings (without ‹). With the station the connections come by themselves.

### SP-43 Plan a hike
**Needs:** a start station and the timetable.
1. With no day selected, open a hike, tap **Choose a day**. Pick one, tap **Next**.
2. Tap the way there, pick another connection; tap **Next**. Scroll up and down in each step.
3. On a phone tap the tab **Explore**, then **Plan for** that day.
4. Reload; tap **Plan**. Then tap **Where** and a suggested hike. Then **×** beside its name.

**Expected:** 1: the days, each with its weather at the hike, none of them picked, "No day yet" and Next grey; still there after the pick; with Next, Travel with the connections there and back. 2: Go? has three sections, **Day plan**, **Check** and **Weather** (a table with a row for each hour of the hike, nothing cut off at 320 px, then the sunshine, the freezing level, sunrise and sunset; **MeteoSwiss ↗** at the right of its title opens the forecast of a place near the hike, not a 404): **Check** has a green checkmark for each thing that's fine, a grey sign for what isn't known, and what speaks against the day;
**Day plan** the day by the hour with the connection picked, each ride's **Ticket ↗** at the right of its own line, **Add to calendar** at the right of the section's title. 3: the map frames the hike (with its train line drawn while Plan is open); on a phone it switches to the map and its main button returns to Go? (on a wide window the map is beside Plan, so Plan stays open). 4: the same hike, day, connection and step; then the other hike, in Day, with the same day picked; then no hike, in Where, the day kept, and its line gone from the map. Back and Next are in view all the time, Back grey in Where; in Go? **Share the day** in Next's place.

### SP-07 The day in Travel
**Needs:** a start station.
1. Plan a hike near a station for tomorrow; look at Travel.
2. Tap the way there, then **Later connections**; pick one.
3. Do the same with the way back.
4. Tap the way there, **No public transport**; tap the hike's times, pick another start. Then **Change** and a connection.

**Expected:** 1: over the steps the day from left to right (SP-34), under them a card for the way there, one for the hike and one for the way back, with the minutes to the start and to spare between them. 2: a sheet with the connections, each with its times, how long and how
many changes, the picked one with its legs; Later adds the next ones; after the pick the hike's times and the way back follow. 4: no ways there and back, the hike starts when you say; then the trains again. A phone's Back closes each sheet.

### SP-34 The day over the steps
**Needs:** a start station; today's local forecast in the bundle (`just forecast`).
1. Plan a hike near a station for tomorrow; look at the summary over the steps, in all of them.
2. Pick a later connection there.
3. Plan it for a day more than 9 days ahead (Another day).
4. Tap **2D** on the picture, reload, tap **3D**.

**Expected:** 1: a picture of the hike with its line, in 3D where the device can (flat until it's made); the day's date, from when to when and the hike's figures, nothing said twice; a strip with the weather's symbol and temperature by the hour, the rides and the hike (in its colour on the map, lunch in it) over the sky's colour (yellow only under a sun, grey under clouds, blue under rain) and the dark, and the hours under it; nothing cut off at 360 px; the overview at most a third of the screen's height.
2: the strip follows. 3: "No forecast for this day yet" once, the strip without weather, the rest as before. 4: the flat map and the button now says **3D**, still flat after the reload; then 3D again, and the button says **2D**.

### SP-08 A way back that's too early
**Needs:** a start station.
1. In Travel pick a much later connection there; look at the way back.
2. Pick another way back.
3. With Zürich HB as the start station open `#activity=hiking&stage=74.02` for a Saturday, in Travel pick nothing.

**Expected:** the ways back are searched again from the new end of the hike, so that none leaves before it. If one does, it says "The way back leaves … before the official hiking time is up." 3 (regression: the plan took a slower way there than the one the ways back were searched from, and a way back over an hour before the finish): there, the first of the connections to arrive; the way back leaves after the finish, or it says "No connection back after the hike."

### SP-09 Lunch and the day
**Needs:** a start station.
1. In Travel tap **Lunch break**, pick another length; then **No lunch**, then a length again.
2. Tap the step **Day**, pick another day, tap **Next**.

**Expected:** 1: the hike ends later or earlier, and the way back with it. It holds for this plan; the usual one is in Settings. 2: Travel again, with that day's connections.

### SP-10 No connection
1. Block `transport.opendata.ch` in the browser's tools and plan a hike; unblock it and tap **Try again**.
2. Plan a hike far from any stop, or one no train reaches in the morning.

**Expected:** 1: "The timetable service can't be reached right now.", then the connections. 2: "No stop near the start" (or the end), or "No connection there that morning."; the hike can still be planned with **No public transport**.

### SP-11 The trains on the map
**Needs:** a build with the OJP key; a start station.
1. Plan a hike, pick its connections, look at the map (on a phone in the tab **Explore**).
2. Pick another connection.
3. In **Where**, pick another hike.

**Expected:** the picked connections are drawn along rails and roads: trains and metro red, buses yellow, boats blue, lifts black, trams blue and funiculars near black, all white striped, a white
circle ringed in teal at each change, and none where you stay on board. The line changes with the pick and leaves the map with the hike. Without the key, no line and no error.

### SP-13 Share a hike
1. Open a hike and turn it round (SP-30); plan another one, so that there's a day and a plan of yours; set a filter.
2. Tap **Share** on the first one's card; paste the link into a new tab.
3. Open **SchweizMobil ↗** at the end of its whole card.

**Expected:** a phone's share sheet, else "Link copied" ("Couldn’t copy the link" if the browser blocks it). The link opens the same hike the same way round, with no day and no filters of yours. SchweizMobil ↗ opens it on schweizmobil.ch.

### SP-45 Share the day
**Needs:** a start station; a phone over https, then a computer.
1. Plan a hike turned round, go to **Go?**, tap **Share the day**, send it to a chat.
2. Open the link.
3. The same on a computer: **Share the day**, paste it into a text.

**Expected:** 1: a picture goes with the link: the name, figures, day and the strip over the steps, as on the screen. 2: the hike, the way round it was planned. 3 (regression: only the link was copied; and on a phone without a start station no picture went): "Link copied"; the name, the figures, the day with its times, the warning if Go? has one, and the link.

### SP-14 Close
1. Click **×** (on a phone the card's handle). Open a hike again and press Escape.
2. In a wide window, open a webcam, open the tab **Weather** over it, press Escape twice.

**Expected:** 1: both close it and drop `stage=` from the URL. 2: one thing at a time: the weather's layers, then the webcam.

### SP-15 A hike that fails to load
1. Open `#activity=hiking&stage=999.99`, on a phone too.

**Expected:** its card says "The hike couldn’t be loaded (…)" (regression: the card was blank), and can be closed.

### SP-16 A trail only a lift reaches
**Needs:** a start station (e.g. Bern).
1. Open `#activity=winter-hiking&stage=S69197.00` (Percorso Mornera, snowshoe: it starts at the top of the Monte Carasso–Mornera cable
   car, which isn't in the timetable) and plan it.

**Expected:** the trains go to the bus stop by the cable car's valley station (Monte Carasso) and back from it,
with "🚡 To the start, the lift …" and "🚡 From the end, the lift …" (Monte Carasso-Mornera, about 11 min with the wait, not in the timetable) and its
website; the hike starts after the ride up. On the map the line goes on from the bus stop, dotted to the
valley station, then up to the trail black and white striped, with white cabin dots. Not "No stop near the start", nor a far stop.

### SP-17 The tickets (regression)
**Needs:** a start station (e.g. Bern), on a computer and on a phone.
1. Plan a hike and go to **Go?**.
2. In **Day plan** click **Ticket ↗** on the way there's line, then on the way back's.

**Expected:** sbb.ch opens with From and To filled in (the start station and the stop by the hike's end, and the
other way round), the day, the time of the picked connection's departure, there and back, and lists connections. It must not open sbb.ch's home page with an empty From/To: that was the bug with
the old `stops=[{"value":…}]` links.
On a phone the SBB Mobile app opens on the same search instead (with "Open supported
links" on for it; else app.sbbmobile.ch's page, whose "open in app" does it).

### SP-18 The schweizmobil.ch link opens the SchweizMobil app (regression)
**Needs:** a phone with the SchweizMobil app, and "Open supported links" on for it (Android: App info → Open by
default).
1. Open a summer stage (e.g. `#activity=hiking&stage=1.03`, Weisstannen → Elm), whole, and tap **SchweizMobil ↗**.

**Expected:** the app opens on the route with that stage picked (03 Weisstannen → Elm). The link is
`schweizmobil.ch/en/hiking-in-switzerland/route-1/stage-3`; it must not be a `/de/wanderland/...` one, which an
app without German hands back to the browser. On a computer it opens the stage's English page on schweizmobil.ch.

### SP-19 Add to calendar
**Needs:** a start station (e.g. Zürich HB), on a computer and on a phone.
1. Plan `#activity=hiking&stage=1.03` for a day; in **Go?** tap **Add to calendar** (Google Calendar, the first time).
2. In Settings set **Calendar** to Apple; tap it again and open the file. Then Microsoft.

**Expected:** it goes straight to the calendar chosen in Settings: Google Calendar's add-event page in a new tab (the Calendar app on
Android), for Apple a calendar file (.ics) that opens in the calendar app, for Microsoft
Outlook on the web's; each one event from leaving the station to back there, the trips' legs and the hike in its
notes, and under each trip its two ticket links, with the stops, the day and the picked connection's departure filled in.

### SP-20 A winter trail's status
**Needs:** winter (December to April), network to schweizmobil.ch.
1. In Winter hiking, open the snowshoe trail **121** (Jaunpass Trail, `#activity=winter-hiking&stage=S68997.00`), then **140**
   (Wetterhorn Trail), then a cantonal trail (no number); each whole.

**Expected:** a line with a dot: green **Open today**, red **Closed today**, or grey **No status
today** / **No live snow report**, as SchweizMobil's app shows it; while the resort reports, **Snow report ↗**
opens its page on snow.myswitzerland.com. A cantonal trail and a summer hike have no such line. Offline, no line
and nothing breaks.

### SP-22 Sunrise and sunset in the plan
**Needs:** a start station.
1. Plan a hike of 4 h or more for a day in December; look at the strip over the steps.
2. Plan one in Geneva and one in the Engadin for the same day.

**Expected:** Sunrise and Sunset with their times under the strip, its dark ends there. They're the hike's place's: a few minutes later in Geneva than in the Engadin.

### SP-23 Legs not walked
1. Open `#activity=hiking&stage=2.07` (Neuchâtel → Murten) and zoom to Lake Neuchâtel; look at its profile.
2. Open `stage=53.03` (Diavolezza → Pontresina), then `stage=7.07` (Luzern → Altdorf).
3. Open a hike without a boat or lift (`stage=1.05`), and the Monte Generoso loop (`stage=635.00`).

**Expected:** the boat across Lake Neuchâtel (the first ~7 km) is dashed white over the hike's line, the
walk after it solid; in the profile that stretch is a thin dashed line with no fill, the km unchanged. Diavolezza's cable car (the first ~3.5 km) and Luzern → Altdorf's boat (nearly all of
it) the same. The plain hike and the Monte Generoso loop (it only crosses the rack railway) have nothing dashed.

### SP-24 Open a hike from a steep 3D view (regression)
**Needs:** a desktop window.
1. Open `#lvl=local,regional,national&map=13.65/47.04076/8.90237/-13/73&base=aerial&3d=1&activity=hiking` (3D,
   tilted 73°, the sky showing at the top).
2. Hover, then click, the orange regional route 55 / 29 line in the valley near the bottom (Pragelpass).
3. Tilt the map to the maximum and click another hike's line.

**Expected:** hovering shows the hike's tip and a pointer; the click opens its card (Pragelpass-Weg). Before
the fix, nothing on the map could be clicked or hovered once the top of the screen showed sky (a MapLibre bug,
patched in `web/vite.config.ts`).

### SP-29 The timetable can't be reached (regression)
**Needs:** a start station; a way to block `transport.opendata.ch` (the browser's developer tools, request blocking).
1. Block it and plan a hike. Open Settings → Start station and search "Thun".
2. Unblock it and tap **Try again** in both.
3. Search a station that doesn't exist, e.g. "Qqxxzz".

**Expected:** 1: both say "The timetable service can't be reached right now.", with **Try again** and no
technical error; the rest of the page stays. 2: the connections and the stations come. 3: "No station called “Qqxxzz”…" instead.

### SP-30 The other way round
**Needs:** a start station.
1. Open `#activity=hiking&stage=1.11` (Grindelwald → Lauterbrunnen); note its figures; tap the button with two arrows beside its name. Reload.
2. **Choose a day**, pick one; in Travel tap the arrows beside the name.
3. Go to Go?, look at the map (on a phone tap **Explore**).
4. Open another hike, then a round trip.

**Expected:** 1: "Lauterbrunnen → Grindelwald"; ascent and descent trade places, the time is the one for that way, the profile is mirrored, start and end trade places on the map; the link has `rev=1`, and it's
still turned after the reload. 2: turned again, still in Travel on the same day, with new connections. 3: the hike on the map runs as planned. 4: the other hike goes its usual way; a round trip has no such button.

### SP-31 The walk from the stop follows the paths (regression)
**Needs:** a start station.
1. Plan `#activity=hiking&stage=30.08` (Poschiavo → San Romerio); in Travel read the minutes from the hike's end to the stop.
2. Turn it round and read the minutes to the start.

**Expected:** 1: about 2 h down to Brusio, if that's the stop (regression: 14 min, the straight line's). 2: longer, about 3 h, as it's
uphill; the hike starts that long after the arrival.

### SP-36 Go?: snow and daylight
**Needs:** a fresh snow forecast (`just snow`), in winter; Bern as the start station; a phone too, or device mode at 375 px.
1. Plan `#activity=hiking&stage=1.11` (over Kleine Scheidegg) for tomorrow; open **Go?**.
2. Pick a later connection there and look at Go? again.
3. Plan a low, short hike without snow, then a trail in Winter hiking that ends well before sunset.

**Expected:** 1: "Take care on …" from 10 cm of snow, "Not advised on …" from 30 cm, with the depth
(the most on the whole way, the pass's too). 2: with an end after sunset, or less than 1 h before it, a line says by how much, and it
follows the connection. 3: no warning, but green checkmarks for what was looked at (closures, avalanche danger, snow, gusts); the winter trail's snow is one of them.

### SP-42 No snow of the slope above on a valley trail
**Needs:** a fresh snow forecast (`just snow`), in winter, with snow on the slopes over the Walensee and none at the lake.
1. Plan Walenstadt → Quinten (route 934) in Hiking, for tomorrow and for 3 days ahead; look at Go?.
2. Plan Via Alpina stage 11 for the same days.

**Expected:** 1: no warning of deep snow. 2: Not advised, with the depth and on how much of the way there are 30 cm or more.
(Regression: a model cell of the slope above gave the lakeside trail 94 cm.)

### SP-37 Go?: an earlier train
**Needs:** in winter; Bern as the start station.
1. Plan a hike of 5–7 h without deep snow for tomorrow, with a connection that has it end after sunset or shortly before it; in Go? tap **Leave at … instead**.
2. Pick the later connection again in Travel.
3. Plan a hike of over 9 h in December (one without deep snow, a storm, a closure or avalanche danger already advising against it).

**Expected:** 1: the plan moves to that connection, the way back too, and the line about sunset goes (or says less). 2: the
warning and its offer are back. 3: no earlier connection, and how long a hike would fit (skipped when another hazard already advises against the day).

### SP-38 Go?: closed trails
**Needs:** Bern as the start station.
1. With **Closures & detours** on (Layers), find a hike running along a closed trail (red on the map); look at its whole card, then plan it for tomorrow and open Go?.
2. Click the closure in the warning, one with an arrow before it (the canton gives a description or a link).
3. Plan a hike that only crosses a closed trail.

**Expected:** 1: "Trail closed" with the place, why and until when, on the card under "On the way today" and in Go?, Not advised (Take care with a detour).
2: the canton's words or links unfold (a closure without either is plain text). 3: nothing for the one crossed.

### SP-39 Go?: avalanche danger
**Needs:** in winter, a region at avalanche danger level 3 or more.
1. In Winter hiking plan for today a snowshoe trail in that region that goes above the height in the region's tip (Weather tab → Avalanches). In Go? click the avalanche line.
2. Plan a low valley walk in the same region.
3. Plan the snowshoe trail for 3 days ahead.

**Expected:** 1: "Avalanche danger 3" (or more) with the region and the height; Not advised from level 4; the click unfolds the problems and the SLF's link.
2: nothing for the valley walk below level 5. 3: no warning for the later day, but "Avalanche danger not checked" with why.

### SP-46 Go?: a storm
**Needs:** a day with gusts from 60 km/h on a hike (Weather tab → Wind shows where).
1. Plan it for that day, open **Go?**.

**Expected:** "Take care", from 90 km/h "Not advised", with the gusts among the reasons.

### SP-41 Go?: what couldn't be checked
**Needs:** a browser whose tools can block a request.
1. Block `api3.geo.admin.ch`, reload, plan a hike and open Go?.
2. Unblock it, reload and plan the hike for 7 days ahead.

**Expected:** 1: "Closures not checked", with why. 2: no "no snow" or the like: the snow and the avalanche danger are not checked, each with a grey sign and why.

### MP-16 Plan without a hike
**Needs:** a start station; a fresh profile.
1. Open **Plan**. Tap **Next**, look at the days, pick one, tap **Back**.
2. Look at the suggested hikes; tap **Show as a list** over them, then reload and look again.
3. Tap one. Tap **Back**, then another one. Pick a day, tap **Next**.
4. Tap **Day**, pick another day, then tap **Where**. Tap **All hikes**.

**Expected:** 1: **Where** first, with three suggested hikes as cards, no weather and no warning on them, Travel and Go? grey; they're near the station, in winter none high up. In Day, the days, each with a small map of Switzerland: the weather in seven places, and
under it the range of the highest temperatures; Next is grey, as there's no hike yet; then the same suggested hikes as before. 2: a card is the same as in Hikes (SF-29). As a list the same without the map on top, still so after the
reload, whatever Hikes shows. 3: its name and the day at the top, in Day, with the day of step 1 still picked; back in Where it's the first, marked **In your plan**, over three others; the other one in its place, in Day too, with the same day; then Travel. 4: the suggestions are the same, whatever the day; then the list in Hikes.

### MP-17 Favourites come first in Where
1. Add a hike of 1 to 6 hours far from the start station to the favourites, in winter one below 1200 m; open **Plan**.

**Expected:** that hike is the first suggested, with "One of your favourites".

### MP-18 Suggested rides and ski trails
**Needs:** `ways/rides.json` in the bundle (`just ways`).
1. In Cycling open **Plan**, tap a suggested ride.
2. In Cross-country skiing do the same.

**Expected:** the suggested rides: cycling and mountain bike routes, or a stage of a long one ("Cycling route, stage 4"), each as in Rides; the click plans that route or stage. In Cross-country skiing they're
ski trails, with how they're groomed.

### SP-47 Plan a ride and a ski trail
**Needs:** a start station.
1. In **Cycling**, open a stage of a route, tap **Choose a day**, pick one, go through Travel and Go?, tap **Explore**, then **Plan for** that day. Reload.
2. Tap **Where**, then one of the suggested rides.
3. In **Cross-country skiing**, open **Plan**, then a ski trail from the list, all four steps.
4. Back to **Cycling**, open **Plan**. Open a whole route with stages.

**Expected:** 1: the same steps as for a hike, in a ride's words; Go? has the closures of the cycling routes; the ride on the map, with its trains; still there after the reload, in its step. 2: that ride is planned, in Day, with the same day picked.
3: Plan starts empty, not with the ride; Go? says that closures are to be asked at the resort, and warns when there's hardly any snow. 4: one plan at a time: where to go is asked again. A whole route has **See the … stages** in place of that button.

### SP-48 A ride from home, or back home
**Needs:** Bern as the start station.
1. In **Cycling**, open route 8, stage 3 (Spiez → Bern), plan it for a day, look at Travel and Go?.
2. In Travel, tap the arrows beside the name.
3. Tap **Start**, pick 10:00.
4. Tap the way back, **No public transport**, then **Change** and a connection.
5. **Go?**, then **Explore**. Reload.
6. Open a route marked one-way in the data (`oneway: true`, not merely a two-way A → B stage), then a round trip.

**Expected:** 1: "You’re back at Bern" after the ride, nothing in red; in Go? a ticket there, none back. 2: Bern → Spiez, up and down swapped, "You’re already at Bern", then the ride and the way back. 3: the way back is searched again for the new time.
4: the ride alone, then with the train back again. 5: a ticket back, none there; the ride's card is Bern → Spiez too; the plan is as it was after the reload. 6: no arrows.

### SP-49 The selected hike and day in every tab
1. Plan a hike from Hikes and pick a day. Open Explore, then Weather, then Hikes.
2. In Explore tap another hike; open Plan, then Explore (in a wide window Hikes). Tap the first one.
3. In Weather tap the selected day again, open Hikes, then Weather again.
4. In Plan tap × beside the hike's name; open Explore and Hikes.

**Expected:** 1: the hike is outlined on the map in each tab, without its card, the day is marked in Weather, and the list says "In your plan" on that hike only. 2: the other one is selected: its card, and Plan has it, at Travel, with the same day. Then the first one again, in Plan too. 3: "The next days" opens, a small map of Switzerland for each day, both when the day is deselected and on coming back to Weather, with no day marked; Plan has no day. 4: the line and the mark are gone.

### SP-50 No hike's card in Weather
Regression: the card of the hike open stayed over the map in Weather.
1. Open a hike (then a ride, a ski trail, one of My Hikes), open the tab **Weather**. Tap **Weather** again; press Escape.
2. Tap another hike on the map there.
3. Open **Explore** (in a wide window **Hikes**).

**Expected:** 1: its card goes, the hike stays selected, marked on the map, with only its bar (SP-55), also after the second tap and Escape. 2: that one is marked and in the bar instead, no card. 3: its card is there, whole as ever.

### SP-51 The hike open goes to Plan with the tab
Regression: with a hike opened in Explore and a day picked in Weather, Plan still asked where to go.
**Needs:** nothing planned (× in Plan), no day picked.
1. Tap a hike on the map in **Explore** (in a wide window beside the list), open **Weather**, pick a day, open **Plan**.
2. In **Explore** tap another hike, open **Plan**.
3. Tap × beside the hike's name.
4. The same as 1 with a ride, a ski trail and one of My Hikes. Then with one of My Hikes still being drawn.

**Expected:** 1: Plan is at Day, with that hike and the day picked; Next goes on to Travel. 2: Plan has the other hike, at Travel, with the same day. 3: back to Where, with nothing planned; the day stays. 4: the same; the one being drawn isn't planned, Plan is at Where.

### SP-52 One selected hike
Regression: with a hike planned, another one tapped was open on the map while Plan still had the first.
**Needs:** a start station.
1. Select a hike, pick a day, in Travel pick another connection. Tap another hike on the map, open **Plan**.
2. Tap the first hike again, open **Plan**, **Travel**.
3. Close its card with ×, open **Plan**. The same with Escape (in a wide window) and a phone's Back.
4. Select a hike, open **Weather**, tap another one on the map, open **Plan**.
5. Select a hike, open a webcam, close it, open **Plan**. On a phone also: **Explore** tapped again, then **Plan**.

**Expected:** 1: Plan has the other hike, at Travel, with the same day. 2: the first one, with the connection picked before. 3: nothing selected: Plan is at Where, the day still picked. 4: Plan has the one tapped in Weather. 5: the hike is still selected, marked on the map, and in Plan.

### SP-53 Weather waits for a day
Regression: The next days could be closed without a day, and a hike then tapped on the map was selected without one.
**Needs:** no day picked, no hike selected.
1. Open **Weather**. Try to close The next days: a swipe down, a tap beside it, Escape, **Weather** again.
2. In a wide window move the map, then click a hike, a webcam and a place on it.
3. On a phone press Back. Open **Weather** again, tap another tab.
4. Open **Weather**, tap a day, tap a hike on the map. Tap the selected day again.

**Expected:** 1: it stays, with no handle and no ×. 2: the map moves, nothing opens and no hike is selected. 3: Explore, then the other tab. 4: the day and the hike are selected; then The next days is back, the hike still selected.

### SP-54 The day is kept without a hike
Regression: with a day picked and no hike selected, a reload lost the day.
**Needs:** no hike selected (× in Plan).
1. Pick a day in **Weather**. Reload, open **Weather**, then **Plan**, **Day**.
2. Tap the day again, so that none is picked. Reload, open **Weather**.

**Expected:** 1: Weather opens on that day, and it's the one picked in Plan. 2: The next days, none picked.

### SP-55 On to the next step, from the card and from Weather
**Needs:** a start station, no day picked, no hike selected.
1. Tap a hike on the map, then its card's main button.
2. Open **Weather**, pick a day 2 days ahead. Look at the bar with the hike's name, tap its button.
3. Go on to **Go?**, open **Weather**, tap the bar's button again.
4. Pick another hike in the list; then open its card (**Explore**, or **Hikes** in a wide window).
5. Open **Weather**, tap a webcam or a place on the map, close it. Tap × in the bar.
6. The same as 2 with a ride, a ski trail and one of My Hikes, and at 320 px.

**Expected:** 1: the button says **Choose a day** and opens Plan at Day. 2: the hike's name, its weather that day and **Plan for** that day; it opens Plan at Travel, with the connections. 3: still at Go?. 4: its Plan opens at Travel, with the same day; the card's button says **Plan for** that day. 5: the webcam's or place's card takes the bar's place, then the bar is back (in a wide window too); × deselects the hike, the day and the tab stay. 6: the same; nothing is cut but a long name, with ….

### SP-56 The selected hike in Where
1. Select a hike, open **Plan**, **Where**. Turn it round in Travel (⇄), back to **Where**.
2. Tap it there. Back in **Where**, tap a suggested one, then **Where** again.
3. With a filter on that leaves the selected one out, look at **Where**. Then **×** beside its name.
4. The same as 1 and 2 with a ride, a ski trail and one of My Hikes.

**Expected:** 1: it's the first in the list, marked **In your plan**, with its figures but no picture (also with the others as cards), over three suggestions, and not among them; then the other way round. 2: on to Day, or to Travel with a day selected; the one tapped is then the first, in place of the one before. 3: still the first; then only the three suggestions. 4: the same; one of My Hikes says so and has no technique or fitness.
