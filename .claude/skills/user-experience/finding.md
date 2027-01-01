# Finding a hike

The second tab, **Hikes** (Rides, Ski trails): `mobile/HikesPage.tsx`, the list in `suggest/`, the search and the filters in `search/`.

## The list

- **All, Cantons, Favourites** and, where the activity has them, **My Hikes** ([my-hikes.md](my-hikes.md)).
- **Sorted by the nearest** with a start station or a place searched, else the hikes by Best views; until another order is picked.
- **Cards or rows**, by the button beside the sort (`suggest/OutingList.tsx`), cards at first; this browser keeps the choice, for Hikes and for Plan each.
- **A row** has the name, what it is and its canton, a small map of Switzerland with where it is, and its **figures**, in a grid of always four
  columns: the figure in bold, its word under it (time, long, up, down, travel, technique, fitness). What isn't known is left out.
- The selected one, Plan's, says **In your plan** under its name, in All, Favourites and My Hikes.
- **A card is that same row with a map on top**: first flat, then a picture in 3D once it's made, on the base map its activity starts with (Satellite, in winter Light), with a spinner until then; in the spinner's place
  a button then changes that card between **2D** and **3D**. Only for the cards on the screen; never on a
  device that's too weak or slow, nor with data saving on (`suggest/able3d.ts`). It's an extra: the flat map says all there is to say.
- "travel" is the estimated time from the start station; without one it isn't there.
- **The same list for the suggestions in Plan**: a change to one is a change to both.
- **A hike, a ride or a ski trail picked in the list goes straight to [Plan](plan.md)**; the list stays until it's loaded. Its card is on Explore. What can't be planned (a route of several days, or one that couldn't be loaded) opens its card, and so does one of My Hikes, where it's changed and shared.
- Closed, on the card or with the phone's Back, it goes back to the list, where it was scrolled to.

## Search

- On Explore a lens; tapped, a box over the whole row. In Hikes, and in a wide window, the box is always there.
- By the starts of the words, accents ignored ("buss burg"). **Places** come first, then the hikes; a place picked is shown on the map with all the routes there.
- The text and the place stay until they're cleared.

## Filters

- Chips over the list: **Filters**, then the presets **Easy going**, **Good workout**, **Big day**. A preset tapped again is off.
- The sheet has length, time, ascent, fitness, technique, distance from the start station, Favourites, Hide hiked; its button says how many match ("Show 976 hikes").
- **By what the hike is, not by the day**: no weather, fog or snow filter. The weather is found in [Weather](layers.md) or in [Plan](plan.md).
- **They narrow the map too**, and a notification says what narrows it, with × to clear it.
- They're in the link ([links.md](links.md)).
