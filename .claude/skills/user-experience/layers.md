# Layers, Legend and Weather

**Layers**, a button at the top right of the map, is what's always there. **Weather**, a tab, is what the weather and the light do on a day.

## Layers

- A short sheet of **tiles** (`mobile/LayersSheet.tsx`): three base maps, **Light**, **National map**, **Satellite**, each (the National map in its winter colours in Winter hiking and Cross-country skiing) with a piece of the map; then the common layers, in every activity first **Public transport**, **Webcams**, **Viewpoints**, **Lifts**, then the activity's own (`firstLayers`), six at most (Trails is on at first in Hiking, off in Winter hiking, where most of these paths aren't cleared; the closures in Hiking and Cycling, in Cycling on at first, for the cycling and the mountain bike routes), each with the sign the map draws.
- **More layers**: the other layers in groups by what they're for (first Activity details: the activity's own routes, in Winter hiking also swisstopo's Snowshoe routes and Ski routes (ski tours, not slopes), off at first and never in the short sheet, then Warnings and restrictions, On the way, Where to stay, To see and do, Rental and sharing, and last Map details: canton borders, the forest and 3D buildings). A group with nothing for the activity isn't there: Cycling and Cross-country skiing have no Warnings and restrictions, Cross-country skiing no To see and do. Three switches are for two layers each, where the activity has both (`switches`): Picnic and shelters, Hotels and guest houses, Huts (the SAC's and the others); on the map each layer keeps its signs, and the Legend lists both. One switched on there joins the short sheet, and its tile stays there while the sheet is open. The activity's routes (Hiking routes, Winter hiking and snowshoe trails, Cycling routes, Cross-country skiing trails) are one switch, on at first and kept per activity: off, they're hidden on the map and in the Legend, never in the list, and the one picked or planned stays drawn. Its tile is only in More layers, never in the short sheet.
- A tile tapped is on at once; a notification says for a few seconds what it shows, and "Zoom in" if it isn't in view yet.
- **Only what goes with the activity**, and only layers with a tile are drawn (`mobile/phoneLayers.ts`): a layer without one could never be switched off.
- Kept in this browser, for each activity.

## Legend

- A page beside More layers (`mobile/Legend.tsx`): what the lines, areas and signs **on the map now** mean, and the scale.
- One that needs a closer zoom says "zoom in to see".
- **A new layer needs its entry** in `mobile/legendGroups.ts`; a test checks it.

## Weather

A tab of its own: the map with the weather and the light on it, to find where to go by them.

- **Only there**: the other tabs' map never shows the weather. Back in Weather it's as it was left, also after a reload.
- **The map's own layers** are as the other tabs have them. On a phone they aren't changed there: its Layers are the weather's. **In a wide window the map's Layers button is there too**, as in every tab, since the weather's are in the column.
- **The day and the hour are always in view** (`mobile/WeatherTime.tsx`): on a phone above the tabs, with a webcam's or a place's card standing on them; in a wide window at the bottom of the map. They float on it, each a pill like the buttons at the top, with no bar behind; only under a card are they a part of it. Nothing closes them, and only a sheet covers them. What has no forecast that day is said there.
- The **hours** and the **days** are in one grid. The hours are the same whatever is on, so **switching a layer never moves the time**; greyed out when nothing on depends on them (snow, avalanches). ▶ plays the day.
- **Its layers** (`mobile/WeatherPanel.tsx`) are tiles to switch on and off, several at once: Weather, Sun, Shadow, Clouds, Fog, Snow, Fresh snow, Avalanches, Wind; the last ones only where the activity has them. The tiles are Explore's own, with the same note when tapped.
- **On a phone** they open as Explore's Layers do: the same button, the same sheet, and **Legend**, a page of it, for what the colours mean. It covers the tabs and the day and the hour, as any sheet does.
- **In a wide window** they're the column's page, what the colours mean under them, with no button of their own and no ×. Picked with a webcam or a place open, they lie over its card; the tab again, or Escape, and the card is back.
- **No hike's card there**, nor a ride's or a ski trail's: one selected stays selected, marked on the map, and its card is back in Explore (in a wide window in Hikes). One tapped in Weather is selected the same way. **It has a bar instead** (`mobile/SelectedBar.tsx`): its name, its weather that day, **×**, which deselects it and keeps the day, and **Plan for Sun 3 Jan**, on to its Plan. On a phone it stands on the day and the hour, in a wide window it's at the top of the column; a webcam's or a place's card takes its place. **Weather** tapped again and Escape leave it selected.
- **A day tapped in Weather is the selected day**, Plan's too, and Weather opens on it; tapped again, it isn't any more. **Without one, Weather shows The next days**, each time the tab is opened and as soon as the day is deselected. Planning a hike keeps the selected day.
- **× left of the days** selects none any more, as the day tapped again. **The next days** is a sheet standing on the tabs, which stay in use (in a wide window in the column): each day with a small map of Switzerland's weather, as in Plan's Day without a hike. **Weather waits for a day**: one tapped is selected and on the map, and nothing else closes them, no handle, × or Escape; another tab, or a phone's Back, leaves. Until then nothing on the map can be tapped, though it still moves. **None is marked**.
- **No forecast for that day**: it says until when it goes, and draws nothing. An avalanche bulletin shows only for the days it's valid; an old danger level must never show for a later day.
