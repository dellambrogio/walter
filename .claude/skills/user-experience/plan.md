# Plan

The third tab: one day out, from the weather to the train home (`mobile/PlanPage.tsx`, `trip/`, the checks in `route/`). It's kept in this browser.

## Without a hike

- **A day first**, each with a small map of Switzerland's weather, as where to go is still open.
- Then **three suggestions** for that day, best first (`search/bestForDay.ts`; doc/scores.md), in [Hikes' own list](finding.md), each with the day's weather as its last line. On a bad day it says so.

## With a hike

From **Plan this hike** on a card, or picked in [the list of Hikes](finding.md). Picked there again, what's planned is at the step it was.

**Four steps**: **Day**, **Travel**, **Check**, **Ready**; once there is a day, any of them can be opened. Next and Back go through them.

- **At the top of every step**: the hike's name, **Change hike** at the right (back to the days, the only way out: a plan has no ×), and once there's a day the overview: when it starts and ends, the weather and the light by the hour as a bar.
- **Day**: the days, with the weather at the hike.
- **Travel**: there, on the way, back. Each way shows what it goes with: the SBB's logo for every train, PostBus's only for its own buses, a plain sign for the others. A tap opens its other connections. Lunch can be changed.
  **⇄** goes the other way round, where that makes sense.
- **Check**: a green tick for what's fine, a grey sign for what isn't known, a warning for what speaks against the day (weather, snow, avalanches, daylight, closures, wind). **Not known is never shown as fine.**
- **Ready**: the day by the hour, the tickets, Add to calendar, Show on the map, Share the day.

## Rules

- **The same for a hike, a ride, a ski trail and one of My Hikes** (`mobile/plannedWay.ts` tells each in one form). One plan at a time; an activity's Plan shows only its own.
- **Without a start station** it asks for one, in its place; with **No public transport** the plan is the way alone, from an hour that can be picked.
- **Starting or ending at the start station**: nothing to take there or back, and it says so.
- **The connection picked is what everything shows**: the map, the overview, Ready, the calendar, the shared picture and the Flyover.
- Another connection there moves the finish, so the ways back are asked again; the last answer stays meanwhile.
- **The timetable can't be reached**: it says so, with Try again; the rest stays. No connection says why ("No stop near the start").
- A warning is never left out of what's shared.
