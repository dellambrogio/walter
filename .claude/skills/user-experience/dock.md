# The dock

The things that matter most, at hand: what the day is for, when, what the weather does, and how the map is seen. The code
is in `app/src/ui/dock/` (`LayerDock.tsx`: the dock; `DayLight.tsx`: the Time popover; `MonthCalendar.tsx`: the
calendar; `useLightPlay.ts`: Play).

## What it is

- **Centred at the bottom**, in the manner of the macOS Dock: a row of colourful icons on a panel. Each icon's name
  shows on hover, a **dot under it while it's on** the icon faded while off, its colours kept.
- It **stays put in every mode** ([mode.md](mode.md)): a mode's own controls go in the [mode bar](mode-bar.md), never
  in the dock. All the layers are in the Layers drawer; the dock has only the few that matter most.

## Its icons, left to right

**At most six**: the activity, the hiking day, Time, Weather, Layers, Map view (five on a desktop, without Map view). One line,
after the activity: it changes what the app offers, the others how the map is seen. My Hikes isn't one: it's a drawer
on the right ([my-hikes.md](my-hikes.md)).

| Icon | Shown | A click |
| --- | --- | --- |
| **Activity** (a pill: its glyph on its colour, its name, ▾) | when there's more than one | opens the activities and Edit activities… ([activity.md](activity.md)) |
| **Hiking day** (a calendar with the day) | always; the activity's day folder names it | opens the calendar: the forecast's days marked (fog and snow too, when the activity has them); a pick sets the day and closes it |
| **Time** (a clock with the hour) | always | opens the Time popover; while Play runs, pauses |
| **Weather** (a sun) | when the activity's weather folder holds a layer | opens a popover of its layers (Weather, Sunlight, Clouds, Fog, Snow depth, Fresh snow, Wind, Avalanches…), a switch each; on while one is |
| **Layers** (three stacked sheets, teal) | always | opens a popover with a switch each: Shadow (the map's light at the hour picked, 12:00 without one) and, when the activity has them, Trails (the hiking trails), Webcams and Viewpoints; on while one is; then **Animate map** (a folded map with a small ▶, never a ▶ / ⏸ button of its own), the switch for what moves on the map (the Layers drawer's Animation has it too, Settings doesn't), which doesn't count for the icon's dot and isn't shown when the system asks for reduced motion; under them **More layers** (an arrow up and out on grey, an icon as the layers'), which closes it and opens the [Layers drawer](layers.md). Each switch is under its group's name, the drawer's sections (Base Maps, Hiking trails, Weather, Places…, Animation last), in their order; a group with none here isn't named. The same in every activity for now (`dockLayers` in `layerSections.ts`) |
| **Map view** (four arrows, slate) | not on a desktop, which has the [map buttons](navigation.md) | opens 3D terrain, North up and the zoom ([navigation.md](navigation.md)) |

## The Time popover

- The hour picked, large, between **‹** and **›** (an hour earlier or later; from no hour, noon), **×** to clear it
  (the map's plain daylight), **Play** on the right. With no hour, the day in its place.
- The day as a **bar of hours**, from an hour before sunrise to an hour after sunset, each coloured like its light,
  sunrise and sunset flagged above at their minute. The hour picked, clicked again: no hour.
- With a hike open and planned for that day: a lane under the bar on the same scale (the way there, the hike, the way
  back) and **Leave, Start, End, Home**, each picking its hour.
- The hour is for the weather layers' forecast (fog, wind, clouds at that hour) and, with Shadow on, the map's light.
- **Play** steps the light from sunrise to sunset, hour by hour, and closes the popover; the hour shows over the clock
  and a tap on Time pauses. It's not a mode: the map stays usable ([mode.md](mode.md)). In Preview, Time follows the
  player.

## The calendar

- The hiking day's popover (`MonthCalendar.tsx`): a month, weeks from Monday, arrows to change month; past days
  disabled, today ringed, the day picked filled.
- **Under each day's number a short bar for each forecast it has**, always in its own place: yellow for the weather,
  blue for the fog, violet for the snow depth (fog and snow only in an activity with them). A day's tooltip names them.
- **Under the month a key** on one line: each forecast's icon in its colour and its name, the days it covers on hover.
- **A day picked closes it** and becomes the hiking day: the weather layers, the filters' weather and the
  [day there](trip.md) follow. With a usual weekday in Settings, the hiking day starts as the next one.

## Popovers

- One open at a time, **above its icon**; a click outside, another icon, or Escape (only the popover, not a panel
  behind it) closes it.
- On a phone, centred on the screen above the dock's row so they stay on screen, solid; the mini dock steps aside while one is open.

## On a phone

- **The whole width**, like the sheets and the bars above it, its icons sharing it alike;
  the activity's short name is under its icon.
- It stays under an open sheet. On a phone in landscape (too short to stop a
  panel above it) it steps aside while a panel is open.
