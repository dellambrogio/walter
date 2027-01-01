# Plan

The third tab: one day out, from the weather to the train home (`mobile/PlanPage.tsx`, `trip/`, the checks in `route/`). It's kept in this browser.

**Four steps**: **Where**, **Day**, **Travel**, **Check**, each a tab.

- **Only the tabs and Back and Next go from one step to another.** A pick (a hike, a day, a connection) stays where it is.
- **Back and Next are always in view**, at the bottom of every step, in the same place; grey where there's nothing to go to. Always these two words.
- Where and Day can always be opened; Travel and Check once there's a hike and a day.

A hike is planned from **Plan this hike** on a card, or picked in Where or in [the list of Hikes](finding.md), which opens Day. Picked there again, what's planned is at the step it was.

## The steps

- **At the top of every step**, once there's a hike: its name, on one line, cut with … if it's long, and the overview: **a picture of it, in 3D or flat** (the button **3D** on it; flat only where the device can't), the day ("No day yet" before), when it starts and ends, its figures, that day's weather in a line, and with the connections the weather and the light by the hour as a bar.
- **Where**: **three suggestions** for the day, best first (`search/bestForDay.ts`; doc/scores.md), in [Hikes' own list](finding.md), each with the day's weather as its last line; today's without a day. On a bad day it says so.
  Over them **All hikes** and **Favourites**, to the list. One picked takes the place of what was planned: a plan has no × and no other way to change its hike.
- **Day**: the days, with the weather at the hike; without a hike, each with a small map of Switzerland's weather, as where to go is still open, and the suggestions in Where are for the one picked.
- **Travel**: there, on the way, back. Each way shows what it goes with: the SBB's logo for every train, PostBus's only for its own buses, a plain sign for the others. A tap opens its other connections. Lunch can be changed.
  **⇄** goes the other way round, where that makes sense.
- **Check**: a green tick for what's fine, a grey sign for what isn't known, a warning for what speaks against the day (weather, snow, avalanches, daylight, closures, wind). **Not known is never shown as fine.**
  Under it the day ready to go: the weather on the way, the day by the hour, the tickets, Add to calendar, Show on the map, Share the day.

## Rules

- **The same for a hike, a ride, a ski trail and one of My Hikes** (`mobile/plannedWay.ts` tells each in one form). One plan at a time; an activity's Plan shows only its own.
- **Without a start station** it asks for one, in its place; with **No public transport** the plan is the way alone, from an hour that can be picked.
- **Starting or ending at the start station**: nothing to take there or back, and it says so.
- **The connection picked is what everything shows**: the map, the overview, Check, the calendar, the shared picture and the Flyover.
- Another connection there moves the finish, so the ways back are asked again; the last answer stays meanwhile.
- **The timetable can't be reached**: it says so, with Try again; the rest stays. No connection says why ("No stop near the start").
- A warning is never left out of what's shared.
