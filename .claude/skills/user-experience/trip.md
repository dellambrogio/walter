# The day there

Getting to a hike and back by public transport, and the day it makes. The code is in `app/src/ui/trip/`
(`TripPlanner.tsx`: the Plan; `PlanCalendar.tsx`: the day view; `TripMenu.tsx`: a trip's connections, pulled down; `CalendarButton.tsx`,
`calendar.ts`: Add to calendar; `TripSummary.tsx`: the phone's card; `openPlan.ts`: the plan for the Flyover and Time).

## Where it is

- In every panel of something walked or skied ([panel.md](panel.md)): a stage, a trail, one of My Hikes, a centre; and a cycling, mountain bike or skating route or stage (its words say ride, not hike), not a whole route with stages.
- **Without a start station**, a hint in its place that opens Settings ([dialog.md](dialog.md)); not with **No public transport** set there: the Plan is then the hike alone, with nothing to pick above it.
- **The day** is the hiking day (the [dock's](dock.md) calendar), else the coming Saturday.

## Connections

No section of their own: each trip in the Plan's timeline is a button that pulls down that way's connections: its
times are drawn as a drop-down field (`08:04 → 09:40 ⌄`), and the list opens right under it. **Ticket ↗** beside it, with the SBB logo, opens the ticket's search.

- **There**: from the start station to the stop at the start; **back**: from the stop at the end
  (the quickest to walk to, or the one picked: [panel.md](panel.md)); another stop picked starts the choices again. Each a
  list (departure → arrival, the hours, the changes), the first picked at first; under it the picked one's legs. Each
  way has its SBB link (the search on sbb.ch, the SBB app on a phone).
- **The list lies over the timeline, which stays as tall**: under its field, over it where there's more room there, a long one scrolls. One at a time; a pick,
  Escape, a click outside or on the trip again closes it.
- **A short ride's button is taller than the ride**, to be read and tapped; its red bar stays to scale.
- **No public transport**, under **Later ›** in either way's list: the plan is the hike alone, from 9:00, without connections, tickets, lifts or their line on the map; the phone's card, the calendar's event, Time, the Flyover and the shared picture too.
  It then stands above the hike as a drop-down field, to pick a connection again, and the hike's times (`09:00 → 16:05 ⌄`) are one too, to pick when it starts: each half hour from 6:00 to 16:00, with when it ends.
- **Later ones**: **Later ›** at the list's end asks for the next two and adds them; they
  stay when one is picked. "No later ones" after the day's last; **Try again** in Later's place when the timetable can't be reached.
- A **lift** between a stop and the trail end is said under the timeline ("To the start", "From the end"), always in view.
- **Picking another connection there moves the finish**, so the ways back are searched again from the new time (the
  last answer stays while they're asked).
- Nothing there says why: "No connection there that morning", "No stop near the start", "No connection back
  after the hike", with the SBB link when there's a stop to search for.

## Plan

- **Lunch**: a break (from Settings, or picked here for this plan), halfway through the hike. Its whole grey box is a
  drop-down of the lengths, in a list no wider than they need; without a break a slim "No lunch" stays there, to add one.
- **The day as a calendar's day view**: the hours, all its boxes the same grey: a block per trip (a red bar at its left), the hike (its bar the colour of its line on the map; a click on the weather's stripe at its right edge fills it with a gradient of its hours' weather, another click makes it grey again) with its lunch, the time to spare before
  the way back, sunrise and sunset where they fall.
- **Add to calendar**, on the Plan's title row, right of its title, in every panel with a Plan: the day in the calendar chosen in Settings (Google, Apple's .ics, Outlook), in
  one click; one event from leaving to being back, the legs, each way's ticket links (the SBB app and sbb.ch) and the hike in its notes. Greyed out without a plan.

- **Its source isn't in the panel**: "Timetable data: opentransportdata.swiss" is in the [Data dialog](dialog.md).

## What else uses it

- **The map**: the picked connections' line, the stops at both ends.
- **The dock's Time**: a lane for the day under the hours, and Leave, Start, End, Home to pick ([dock.md](dock.md)).
- **Flyover**: it flies along the hike at this day's times, its lunch too, without the rides ([mode-bar.md](mode-bar.md)).
- **The phone's card**: the picked connections in one line, then the day's conditions in a few characters.

## Rules

- **Choices are kept per plan and day**: another hike or another day starts from the defaults again (Settings' lunch break, and with public transport or without).
- **One planned day per open hike**: what the panel picked is what the map, Time and the Flyover show.
- The timetable can't be reached: the Plan says so, with **Try again** and no technical error; the rest of the panel
  stays. The station search (Settings, Welcome) says the same, and in other words when no station has that name.
