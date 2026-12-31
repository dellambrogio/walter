# Test cases

By hand, with `just dev-web`, at 390 × 780 or on a phone; those named “wide window” at 1440 × 900.

### WB-01 From the country to a hike
1. On Map, tap a canton's bubble. 2. Tap **See list**, then **Big day**. 3. Tap a hike. 4. Tap **3D**, then again. 5. Drag the card's handle down.

**Expected:** 0: all of Switzerland is in view, a bubble with its number of hikes on each canton that has some, none over another. 1: the map goes there, the bubbles
give way to the hikes, a notification above the tabs says the canton and how many. 2: the list has only that canton's hikes, then only the long ones;
both are red in the row of buttons. 3: the map with the hike above its card (time, length, ascent). 4: the mountains, and flat again. 5: back to the list.

### WB-02 Search and sort
Regression: the Sort by sheet opened under the tabs, and after picking a place the list wasn't sorted by the nearest.
1. Search `grindelwald`; tap the first place. 2. Tap **Hikes**, then **Nearest**. 3. Pick **Longest**. 4. On Map, tap × on the notification.

**Expected:** 1: places above the hikes; the map goes there, the keyboard closes. 2: the nearest first, each with its distance; the sheet is
over the tabs. 3: the longest first. 4: the notification and the search are empty, the bubbles are back once zoomed out.

### WB-03 Plan a hike
Needs a start station and the timetable. 1. Open a hike, tap **Plan this hike**. 2. Pick a day. 3. Pick another connection, tap **Next** twice.
4. Tap **See the hike on the map**, then **Back to the plan**. 5. Reload; tap **Plan**. 6. Tap ×.

**Expected:** 1: the days, each with its weather at the hike. 2: the connections there and back. 3: Check has a green checkmark for each thing that's fine, a grey sign for what isn't known, and says what speaks against the day (closures, snow,
avalanche danger, daylight) and what wasn't checked; Ready has the day by the hour, with the connection picked, Add to calendar, the tickets and Share.
4: back at Ready. 5: the same hike, day and step. 6: Plan asks for a day.

### WB-04 Plan without a hike
1. Tap **Plan**. 2. Pick a day. 3. Tap a hike, then **Plan this hike**.

**Expected:** 1: the days, two beside each other, each with a small map of Switzerland: the weather in seven places, and under it the range of the highest temperatures. 2: **Suggested hikes**, three for that day, each with its time, length, climb, temperature and weather in a row (also when a warning says it isn't a good one). 3: straight to Travel, for that day.

### WB-05 First visit, activity, season
1. In a new browser open the app; pick **Cycling**, **Next**, a station, **Start**. 2. The logo → **Activity** → **Hiking**.
3. Clear `walter.mobile.season` from the local storage, and open the site in winter with Hiking on.

**Expected:** 1: asked for the activity, then the station; the second tab is Rides. 2: it's Hikes again, nothing offers another
season. 3: a notification offers winter hiking; × and it doesn't come back.

### WB-06 The other way round
1. Open a hike that isn't a round trip; tap the button with two arrows beside its name. 2. Tap **Plan this hike**, pick a day, tap it again in Travel.
3. Go to Ready, tap **See the hike on the map**. 4. Open a round trip. 5. Swap a hike, plan it, and in Ready share it; open the link.

**Expected:** 1: the start and end change places in the name and on the map, the ascent, descent, time and profile with them. 2: turned again, still in Travel on the
same day, with new connections. 3: the hike on the map runs as planned, and the card says **Back to the plan**. 4: no such button. 5: the hike opens the way round it was planned.

### WB-07 Hiked
Regression: with a filter on, Favourites left out the favourite rides that didn't match it.
1. Open a hike, tap **Details**, then **Mark as hiked**. 2. Close it; look at Hikes, then **Favourites**; reload.
3. Open it from there and tap **Hiked**. 4. In Cycling, star a ride and mark it as ridden; turn on **Hide ridden** and another filter it doesn't match; look at Favourites.

**Expected:** 1: a green tick beside its name, also with the details closed. 2: the tick in the list; Favourites has a group Hiked with it, below the favourites, still after the
reload. 3: the ticks and the group are gone. 4: the ride isn't in the list, but still in Favourites, and in its group Ridden.

### WB-08 Share a hike, and fly along it
1. Open a hike, swap it, tap **Share** on its card; open the link. 2. Tap **Details**, then **Fly along it**; drag the handle at the top down.
3. Plan this hike for another day with a connection, see it on the map and fly along it. 4. Open another hike and fly along that one.

**Expected:** 1: the hike opens the same way round, with no day and no filters of yours. 2: the flight goes the way round it's shown; the handle is back at the card.
3: it's on the planned day, from the planned start. 4: not with the planned hike's times.

### WB-09 The lens
1. On Map, tap the lens. 2. Tap ×. 3. Tap it again, type `rigi`. 4. Tap **Map**. 5. Open a hike; look at the top row. 6. Tap **Plan**.

**Expected:** 1: the box has the whole row, with the keyboard up. 2: the lens again, with Conditions and Layers. 3: at the first letter the results, still typing in the
same box. 4: the lens, and “rigi” in the notification above the tabs. 5: 3D is there too, nothing is cut off. 6: the logo where it is on Map and Hikes, the title under it, no lens; the logo opens the menu.

### WB-10 The menu
1. Tap Walter's logo. 2. Tap beside the sheet. 3. Open it again, tap **Activity**, pick another. 4. Open it, tap **Settings**; close them.

**Expected:** 1: a sheet from the bottom, with the activity and the start station as they are now. 2: closed. 3: the activity is changed, and the menu says so.
4: the settings, then the page as it was.

### WB-11 The menu's pages
1. In the menu open **Settings**; tap **Lunch break**, pick another. 2. **Start station**: search one and pick it. 3. Tap ‹. 4. Open **Data**, each of its three pages, with ‹
between them. 5. Open **About** and **Developer**. 6. In Plan, Travel, tap **Choose start station** (without one).

**Expected:** 1, 2: back at Settings, which says the new one. 3: the menu, with the new station. 4, 5: the same sheet and rows everywhere, nothing cut off at the sides;
the handle, dragged down or tapped, closes it all. 6: Settings, without ‹.

### WB-12 Back, on an Android phone
1. Open a hike; open the menu, **Settings**, **Lunch break**. 2. Press the phone's Back three times, without touching the screen. 3. Press it once more. 4. Open **Layers**, close it
with its handle, press Back.

**Expected:** 2: Settings, the menu, then the hike's card. 3: the card is closed. 4: Back does what it would have without Layers. Walter is never left.

### WB-13 Clearing a canton, the filters and the search
1. On Map, tap a canton's bubble. 2. Tap **×** in the bar above the tabs. 3. Tap a canton again, **See list**, then **Big day**; tap **Map**, then **×**.
4. In Hikes, type `zzzz`, then tap **Clear search and filters**.

**Expected:** 2: the bar is gone; zoomed out, the bubbles are back. 3: the canton and the filter are both gone. 4: all the hikes again.

### WB-14 The day in Travel
Needs: a start station. 1. Plan a hike for tomorrow; look at Travel. 2. Tap the way there, pick a later connection. 3. Tap **Lunch break**, pick **No lunch**.
4. Tap the way there, **No public transport**; tap the hike's times, pick another start.

**Expected:** 1: over the steps, the day from left to right, with the weather by hour, light and dark, the rides and the hike (in Check and Ready too); under them a card for the way there, the hike and the way back. 2: a sheet with the connections, the picked one with its changes; the hike's times and
the way back follow. 3: the hike ends earlier. 4: no ways there and back; the hike starts then. A phone's Back closes each sheet.

### WB-15 Sharing the day
Needs: a phone, over https. 1. Plan a hike, go to **Ready**, tap **Share**, send it to a chat.

**Expected:** 1: a picture goes with the link: the name, figures, day and overview over the steps, as on the screen.

### WB-16 The day in the other panels
Needs: a start station. 1. Open one of your drawn hikes whole, then a ride and a ski trail. 2. Tap **Edit** on the drawn hike, use **Undo**, **Redo**, **Reverse**, **Loop** and **Clear**, swipe the card down, then **Cancel**.
3. In Cycling, open a route with stages, tap **See the … stages**, then one, then **All stages**. 4. On a phone, open a ski trail whole, tap **Panorama**, then the map.
5. Open the drawn hike from **My Hikes**, change its **Name**, tap **Edit**, move a point, tap **Done**, close it.

**Expected:** 1: none has weather or trains, each has its **Plan this …**; the drawn hike has its stops, to pick another.
2: the same card, with the tools in it, its figures following the line; the swipe doesn't leave it, Cancel goes back to it as saved. 3: the stage in the same card, from its top; then the whole route again. 4: the card makes room for the map, then for the view. 5: the new name at the top; while drawing, the small card with the tools; then the card again, and closed, the list.

### WB-17 A storm in Check
Needs: a day with gusts from 60 km/h on a hike. 1. Plan it for that day, open **Check**.

**Expected:** 1: “Take care”, from 90 km/h “Not advised”, with the gusts among the reasons.

### WB-18 Wide window: the list and the map
1. Open the app. 2. Put the mouse on a hike in the list whose way is in view. 3. Scroll the list, click a hike. 4. Click **×**. 5. Click a hike's line on the map. 6. Type `rigi` in the search.
7. Click **Filters**, move **Length**, drag the map. 8. Open the menu, then **Layers**.

**Expected:** 1: a column on the left with Hikes and Plan, the map beside it with the cantons' bubbles, + and − at its bottom right. 2: its line stands out on the map. 3: the whole hike
in the column, its way in view and not under it. 4: the list, where it was scrolled to. 5: that hike in the column. 6: the list of those matching, over the hike.
7: the filters are in the column, their button counts the hikes, the map can be moved. 8: the menu is under the logo, Layers under its button.

### WB-19 Wide window: the plan beside the map
Needs: a start station. 1. Open a hike, click **Plan this hike**, pick a day. 2. Click the map where there's nothing. 3. Click another hike on the map, then its **×**. 4. In Ready, move the map away, click **Show on the map**.
5. Click × beside the plan's title.

**Expected:** 1: the steps are in the column, the hike and its trains on the map. 2: the hike stays, the map doesn't move. 3: the other hike over the plan, then the plan at the same step, with its own
hike on the map again. 4: the map is back on the hike, the plan still open. 5: Plan asks for a day, and the hike is gone from the map.

### WB-20 From wide to narrow and back
1. In a wide window open a hike. 2. Make the window narrower than 720 px. 3. Make it wide again. 4. Do the same with a ride and with a webcam.

**Expected:** 2: the phone's layout, the same hike in its card, three tabs at the bottom. 3: the column again, with the hike. 4: the same, nothing cut off or left behind.

### WB-21 More layers
1. On Map with all of Switzerland in view, open **Layers**, tap **More layers**. 2. Switch on **Drinking water** and **Slopes over 30°**, tap **‹**. 3. Switch Drinking water off and on again. 4. Close, zoom in on a
mountain village, tap a tap's sign. 5. Open Layers, More layers, press the phone's Back twice. 6. Change the activity to Winter hiking, open More layers.

**Expected:** 1: tiles, three to a row, in groups by what they're for. 2: a ring round each, and for a few seconds a note on what the last one shows and “Zoom in to see it”; then both are in the short sheet, with a note “Zoom in to see” them. 3: its tile stays while the sheet
is open. 4: the signs and the slopes are on the map, the tap opens its card. 5: the short sheet, then the map. 6: only what goes with winter: no drinking water, picnic or guardian dogs.

### WB-29 The legend
1. On Map with all of Switzerland in view, in Hiking, open **Layers**, tap **Legend**. 2. **‹**, **More layers**, switch on **Slopes over 30°**, **Lifts** and **Drinking water**, back to Legend. 3. Close, zoom in on a mountain village, open it again. 4. Change the activity to Cycling, open it.
5. In More layers pick **National map**, tap **‹**.

**Expected:** 1: the hikes' lines and the three kinds of trail, these with “zoom in to see”, and the scale. 2: also the slopes' colours, the lifts' lines and the tap. 3: nothing says “zoom in to see”; each line and sign looks as on the map. 4: the cycling routes, paved and unpaved, no hikes.
5: a fourth base map in the short sheet, chosen.

### WB-22 Find a hike by the weather
Needs: a fresh forecast (`just weather`). 1. On Map with all of Switzerland in view, tap **Conditions** at the top right. 2. Switch on and off each of **Sun**, **Clouds**, **Fog**, **Snow** and **Wind**, and some together (Sun and Fog; Snow and Wind); move the hour.
Then **Fresh snow** and **Avalanches**, today and on a later day. 3. Set the hour to 08:00, tap **Shadow** too (the hour stays), then tap **▶** beside the hours. 4. Tap the last day. 5. Back on tomorrow, with Sun, zoom in and tap a hike in the sun, then **Plan this hike**. 6. Back on Map, tap **Conditions**, then drag the panel's handle down.

**Expected:** 1: a panel at the bottom with the day and the hour, the weather's symbols on the map, no canton bubbles; the map can still be moved. 2: all those on are on the map, their colours explained under the panel's title (the weather's symbols need none), which **Legend**, right of the title, hides and shows, and the tiles don't move; with only Snow, Fresh snow or Avalanches on the hour is greyed out; the avalanche danger is there today (tomorrow too once the evening's bulletin is out), on a later day the panel says there's no bulletin yet and the map shows none. 3: the
hours go by from the one picked to the last and stop there, the mountains' shadows turning with the sun, over the conditions; ▶ again starts from the first. 4: a condition without a forecast for that day says until when it goes, and nothing of it is on the map. 5: the hike's card opens with the weather still
on the map; Plan has tomorrow as its day. 6: with the hike still open, the button brings the panel up over its card, with the conditions, the day and the hour as they were left, and the handle dragged down brings the card back; the plain map, with the bubbles once zoomed out.

### WB-23 Webcams
Needs: a phone. 1. In Layers switch on **Webcams**, zoom in near Pilatus and tap a camera's sign. 2. Swipe the picture sideways. 3. Tap the picture, then the picture again, twice.
4. Tap **North**, **South**, **West** and **East** at the bottom, then the phone's Back. 5. Open it full screen again, tap Ticino on the small map of Switzerland, then the pin at the top right. 6. Drag the card's handle down; open a camera again and tap the handle.

**Expected:** 1: a card with the name, the picture from edge to edge and its site. 2: a 360° one goes round; the card stays. 3: full screen; the name and the buttons go, then they're back.
4: each time the closest camera that way, the buttons staying in place (greyed out where there's none), then the last one's card, the map on it if it wasn't in view. 5: a camera in Ticino, its dot there on the small map; the map up close on it, its card open. 6: closed at once, both times.

### WB-24 The handle closes, on a phone
1. Open each of the menu, **Layers**, **Conditions**, a hike, a viewpoint and a closure on the map; drag its handle down a little and let go, then well down. 2. Open a hike, drag its handle up, then down a little past the title, then again. 3. Open it whole and drag the handle to the bottom of the screen.
4. Open a sheet, tap its handle. 5. Open a hike from Hikes, tap **Map**; open a webcam, tap **Map**; open a hike, **Conditions** over it, tap **Map** twice. 6. The same as 1 in a wide window.

**Expected:** 1: none has a ×; it follows the finger, springs back, then closes. 2: the whole hike, its short card, closed. 3: closed at once. 4: closed. 5: closed each time, still on the map; Conditions first, then the hike. 6: a ×, no handle.

### WB-25 Viewpoints
Needs: a phone. 1. In Layers switch on **Viewpoints**, zoom in and tap one near the bottom of the map. 2. Drag the panorama sideways. 3. Tap the full screen button, then **North**, then the small map of Switzerland. 4. Press the phone's Back. 5. Drag the card's handle down.

**Expected:** 1: a webcam's card with the panorama from edge to edge, no summary to unfold; the map moves so that the viewpoint is above it. 2: the view turns, the card stays. 3: another viewpoint each time.
4: the last one's card, the map on it. 5: closed.

### WB-26 Plan a ride and a ski trail
Needs: a start station. 1. In **Cycling**, open a stage of a route, tap **Plan this ride**, pick a day, go through **Travel**, **Check** and **Ready**, tap **Show on the map**, then **Back to the plan**.
2. Reload. 3. Tap **Change ride**, pick a day, open one of the suggested rides, plan it. 4. In **Cross-country skiing**, open **Plan**, then a ski trail from the list, **Plan this ski trail**, all four steps. 5. Back to **Cycling**, open **Plan**. 6. Open a whole route with stages.

**Expected:** 1: the same steps as for a hike, in a ride's words; Check has the closures of the cycling routes; the ride on the map, with its trains. 2: the plan is still there, in its step. 3: straight to Travel, the day is known.
4: Plan starts empty, not with the ride; Check says that closures are to be asked at the resort, and warns when there's hardly any snow. 5: one plan at a time: the days to pick from. 6: **See the … stages** in place of Plan this ride.

### WB-27 A ride the other way, from home and back home
Needs: Bern as the start station. 1. In **Cycling**, open route 8, stage 3 (Spiez → Bern), plan it for a day, look at **Travel** and **Ready**. 2. In Travel, tap the arrows beside the name. 3. Tap **Start**, pick 10:00. 4. Tap **Back**, **No public transport**, then
**Change** and a connection. 5. **Ready**, then **Show on the map**. 6. Reload. 7. Open a one-way route or a round trip.

**Expected:** 1: “You’re back at Bern” after the ride, nothing in red; in Ready a ticket there, none back. 2: Bern → Spiez, up and down swapped, “You’re already at Bern”, then the ride and the way back. 3: the way back is searched again for the new time.
4: the ride alone, then with the train back again. 5: a ticket back, none there; the ride's card is Bern → Spiez too. 6: the plan is as it was. 7: no arrows.

### WB-30 My Hikes, a list of its own
Needs: no hikes of your own, a file exported from another browser. 1. Hikes, **My Hikes**. 2. **New hike**, add two points, **Save**, close it. 3. **New hike** again, add two points, **Cancel**.
4. Open the saved one, mark it **Hiked**, close it. 5. Delete it, then **Import** the file. 6. Look at **Favourites**, then switch to Cycling with My Hikes picked.

**Expected:** 1: it says there are none, with New hike and Import. 2: the map to draw on; then the hike's card; closed, the list with it. 3: it asks before it's lost, then the list again.
4: it's under Hiked. 5: the file's hikes are listed at once. 6: no hikes of your own among them; Cycling has no My Hikes and shows All.

### WB-32 My Hikes on the map, on or off
Needs: no hikes of your own, a file exported from another browser. 1. In Hiking, open Layers. 2. Hikes, **My Hikes**, **Import** the file, look at the map where its hikes are. 3. In My Hikes switch **Show on the map** off, look at the map, open Layers. 4. Tap **My Hikes** there. 5. Switch it off, reload. 6. Open a hike from the list. 7. Layers in Cycling.

**Expected:** 1: no My Hikes tile. 2: they're on the map, dashed. 3: gone from the map; Layers has the tile, off. 4: back on the map, and on in the list too. 5: still off. 6: the one open shows all the same. 7: no tile.

### WB-31 The hikes as cards
1. Hikes, tap the grid button beside the sort; scroll down past 30. 2. Open a card, close it. 3. **Favourites**, with a favourite and a hiked one. 4. Reload, open Hikes. 5. Cycling and Cross-country skiing. 6. The button again.

**Expected:** 1: cards with a map, the hike's line, time, length, up and down; more come while scrolling. 2: the list of cards again. 3: cards too. 4: still cards. 5: each with its own line on its map. 6: rows again.

### WB-28 Plan one of My Hikes
Needs: a start station, a drawn hike. 1. Open it, tap **Plan this hike**, all four steps. 2. **Show on the map**, **Edit**, **Reverse**, **Done**, then **Back to the plan**. 3. Reload. 4. Open it on the map, **Delete** it, open Plan.

**Expected:** 1: the same as for another hike, with its name in place of from where to where. 2: the plan goes the other way round, at the same step. 3: it's still there. 4: Plan is empty.
