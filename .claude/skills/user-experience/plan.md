# Plan

The third tab: one day out, from the weather to the train home (`mobile/PlanPage.tsx`, `trip/`, the checks in `route/`). It's kept in this browser.

**Four steps**: **Where**, **Day**, **Travel**, **Go?**, each a tab.

- **Only the tabs and Back and Next go from one step to another.** A day or a connection picked stays where it is. The one exception: **a hike picked in Where goes on to the first step still to do**.
- **Back and Next are always in view**, at the bottom of every step, in the same place; grey where there's nothing to go to. Always these two words, but in Go?, the last step, **Share the day** is in Next's place.
- Where and Day can always be opened; Travel and Go? once there's a hike and a day.

**There is one selected hike, the same in every tab**: one tapped anywhere (the map, a list, Where, also in Weather) is selected as soon as it's loaded, in place of the one before, and Plan is that one's. **Its button** says what's next and opens Plan there: **Choose a day**, or **Plan for Sun 3 Jan** with a day selected, at Travel or the later step it was at (`nextStep`, `selection/useSelectedHike.ts`). One being drawn is selected once it's saved; a route of several days can't be, only a stage of it, and opening one deselects.

**A step already done is skipped**: another hike's Plan starts at Day, or at Travel with a day selected. The same one selected again is at the step, and the way round, it was.

## The steps

- **At the top of every step**, once there's a hike: its name, on one line, cut with … if it's long, **×** at its right, which takes it out of the plan (back to Where, the day kept), and the overview, **at most a third of the screen**, the picture taking what the rest leaves: **a picture of it, in 3D or flat** (the lists' small button **2D** / **3D** on it, once there are both), the day ("No day yet" before), when it starts and ends, its figures, and with the connections the weather and the light by the hour as a bar, **in the colour of the weather over it** (yellow only for sun; cloud grey, rain blue, snow pale blue; plain without a forecast; dark by night), the same in the shared picture. **Nothing twice**: that day's weather in a line only while there's none by the hour; the station, sunrise and sunset aren't in it.
- **Where**: **the selected hike first**, marked In your plan, without a picture, as the overview has it, whatever the filters (`suggest/selectedOuting.ts`); tapped, it goes on as any other. Then **three suggestions** by what they are, **never by the day**, which is the next step: the favourites first, then near the start station with the best views, those likely under snow at this time of the year last (`suggest/whereTo.ts`; doc/scores.md), in [Hikes' own list](finding.md). No weather and no warning there, and the selected one never twice.
  Over them **All hikes** and **Favourites**, to the list. One picked takes the place of what was planned.
- **Day**: **none is ever picked for you**, and Next waits for one. **The selected day is one for the whole app**, as the selected hike is, and both are kept over a reload, each without the other too, the day until it has gone by: one tapped in Weather is picked here too, and it changes only when someone picks another or deselects it, never with the hike. Only a link to a hike on its day brings one. The one picked, tapped again, isn't any more. The days, with the weather at the hike; without a hike, each with a small map of Switzerland's weather, as where to go is still open.
- **Travel**: there, on the way, back. Each way shows what it goes with: the SBB's logo for every train, PostBus's only for its own buses, a plain sign for the others. A tap opens its other connections. Lunch can be changed.
  **⇄** goes the other way round, where that makes sense.
- **Go?**, in three sections, **Day plan**, **Check** and then **Weather**. **Day plan**: Add to calendar at the right of its title, the day by the hour, each ride's ticket on its own line. No button to the map: on a phone it's the tab Explore, in a wide window it's beside the plan. The overview has the weather at a glance, and Weather only its details.
  **Check**: a green tick for what's fine, a grey sign for what isn't known, a warning for what speaks against the day (weather, snow, avalanches, daylight, closures, wind). **Not known is never shown as fine.**
  **Weather**: a table of the hours with some of the hike in them (sky, temperature from the lowest to the highest point, rain or snow with how likely under it, gusts; five columns at most, each number with its unit, to be read at 320 px), then the sunshine in all, the freezing level, sunrise and sunset. **MeteoSwiss ↗** at the right of its title, as Add to calendar: the place's forecast there, or the nearest place's. Without a forecast by the hour, the day's in a line; what isn't known is –.

## Rules

- **The same for a hike, a ride, a ski trail and one of My Hikes** (`selection/plannedWay.ts` tells each in one form). One plan at a time; an activity's Plan shows only its own. **Another activity deselects it**; the day stays.
- **Without a start station** it asks for one, in its place; with **No public transport** the plan is the way alone, from an hour that can be picked.
- **Starting or ending at the start station**: nothing to take there or back, and it says so.
- **What's picked in Travel** (the connections, when to start, lunch) **is kept over a reload**, for that hike, day and start station, for the last dozen: back to a hike on the same day, its trains are there again.
- **The connection picked is what everything shows**: the map, the overview, Go?, the calendar, the shared picture and the Flyover.
- **Until one is picked**: there, the first to arrive; back, the first once the hike is over, never one before. With none, it says so.
- Another connection there moves the finish, so the ways back are asked again; the last answer stays meanwhile.
- **The timetable can't be reached**: it says so, with Try again; the rest stays. No connection says why ("No stop near the start").
- A warning is never left out of what's shared.
