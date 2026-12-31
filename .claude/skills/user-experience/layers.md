# Layers, Legend and Conditions

Two buttons at the top right of the map. **Conditions** is what the weather and the light do on a day; **Layers** is what's always there.

## Layers

- A short sheet of **tiles** (`mobile/LayersSheet.tsx`): the base maps **Light**, **Winter**, **Satellite**, each with a piece of the map; then the common layers, each with the sign the map draws.
- **More layers**: the two national maps, then the others in groups by what they're for (Skiing, Nature, Food and rest, To see and do, Places to sleep, Getting around). One switched on there joins the short sheet, and its tile stays there while the sheet is open.
- A tile tapped is on at once; a notification says for a few seconds what it shows, and "Zoom in" if it isn't in view yet.
- **Only what goes with the activity**, and only layers with a tile are drawn (`mobile/phoneLayers.ts`): a layer without one could never be switched off.
- Kept in this browser, for each activity.

## Legend

- A page beside More layers (`mobile/Legend.tsx`): what the lines, areas and signs **on the map now** mean, and the scale.
- One that needs a closer zoom says "zoom in to see".
- **A new layer needs its entry** in `mobile/legendGroups.ts`; a test checks it.

## Conditions

To find where to go by the weather and the light (`mobile/WeatherPanel.tsx`, `mobile/mapWeather.ts`).

- **Tiles, several at once**: Weather, Sun, Shadow, Clouds, Fog, Snow, Fresh snow, Avalanches, Wind; the last ones only where the activity has them.
- Then the **hours** and the **days**, in one grid. The hours are the same whatever is on, so **switching a layer never moves the time**; greyed out when nothing on depends on them (snow, avalanches). ▶ plays the day.
- **What the colours mean** is in the panel, under its title; **Legend**, right of the title, shows or hides it. The tiles stay where they are.
- The map stays free: it can be moved and a hike tapped, whose card lies over the panel.
- It has **its own day**, and doesn't change the plan's; **Plan this hike** takes it over.
- **Closed, it stays on the map**: a label at the bottom says what and for when (`mobile/WeatherLabel.tsx`); a tap on it, or on the button, brings the panel back as it was left. **×** on the label or **Turn off** in the panel clears the map. On a phone a card hides the label.
- **No forecast for that day**: it says until when it goes, and draws nothing. An avalanche bulletin shows only for the days it's valid; an old danger level must never show for a later day.
