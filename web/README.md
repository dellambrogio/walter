# Walter, phone first

Walter's app since 1.0: a static site at https://heywalter.ch/ (`.github/workflows/site.yml`), also in the Android and iPhone apps. It started as a copy of
`app/`, the one before, with a new interface (`src/ui/mobile/`), and shares no code with it. `app/` is no longer online: it's kept for reference.

```bash
just dev        # http://localhost:5180/, and on the address it prints for a phone in the same Wi-Fi
npm run build && npm run lint && npm test
npm run preview  # the build, at http://localhost:4173/
```

The test cases to go through by hand are in [qa/testcases/](../qa/README.md).

## How it behaves

- It has a **part** of what `app/` had: no own activities or specialist layers (tree types, vegetation height).
  One of My Hikes is drawn in the same card as it's looked at, with the tools in it and **Cancel** at its top.
- The lists in Hikes (All and Favourites) are rows or **cards**, by the button beside the sort; a card is the same row with a map on top. Plan's suggested hikes have the same list and button (`suggest/OutingList.tsx`). They're cards at first; this browser keeps the choice for each.
  The map of each card on the screen is replaced by a picture in 3D once it's made (`suggest/use3d.ts`), with a spinner until then; cards scrolled past are left out, and with data saving on none is made. A phone makes them if it's strong enough, on a quick connection and quick at it (`suggest/able3d.ts`).
- **My Hikes** are a list of their own in Hikes (All, Cantons, Favourites, My Hikes), with **New hike** and, while it's empty, **Import**; only for the activities that have them. **Show on the map** there and the My Hikes tile in Layers (once there is one) are the same switch; saving or importing turns it on.
- A **ride**, a **ski trail** (or sledge run), a **cross-country centre** (in the ski trails' **More layers**) and one of **My Hikes** open in a hike's card (`mobile/WayCard.tsx`, shared). **Hikes, rides and ski trails go the same way**: Map → list → Plan. Each card has
  **Plan this hike / ride / ski trail**, and no weather nor trains: those are Plan's, whose four steps are the same for all (`mobile/plannedWay.ts` tells each in one form). There's one plan at a time; each kind of activity's Plan shows only its own.
  One of My Hikes is planned in the same way; a change to it changes the plan. A centre can't be planned. A route of several days has
  **See the 8 stages**, each stage opening in the same card: a day is planned for a stage, not for the whole route.
  A hike and a ride can be **swapped**, start for end, in the card and in Travel; not a round trip, a one-way route, a ski trail nor one of My Hikes (**Edit** has Reverse).
- A plan that **starts or ends at the start station** (its stop has that name, or is within 300 m) has nothing to take there or back: it says so, and from home the start can be picked.
- On a phone, controls are only at the **top** (Walter's logo, which is the menu, search, Conditions, Layers) and at the **bottom** (the tabs Map, Hikes, Plan; the second
  is named after the activity), never at the sides. North up is there only while the map is turned. Buttons say what they are in words.
- **Map and Hikes are for finding** a hike, by what it is: canton, length, views, distance. **Plan is for the day**: weather, trains, snow,
  closures. A control about the day doesn't go in the first two, but for the map's Conditions. What's closed today is on the hike's card too.
- **Search** is a lens on Map; tapped, it's a box over the whole row. In Hikes the box is always there. Plan has none: only the logo, where Map and Hikes have it, with the title under it. A plan has no ×: **Change hike**, at the top right in every step, goes back to the days.
- A new visitor starts on a hike near their station, or at a famous place, in 3D (`src/ui/app/firstOuting.ts`); later visits on the flat map round the station.
- Zoomed out and flat, the map has a bubble per canton with its number of hikes. What narrows the hikes (canton, filters, search) is in a notification above
  the tabs, with × to clear it: never narrowed without saying so.
- **Notifications** are all one kind, in one place (`ui/notification/`): on a phone just above the tabs or what's open over them (a card, a sheet), at the bottom of the map in a wide window, one at a time. `notify()` says what just happened (a link copied, what a layer
  shows) and goes by itself; `useNotice()` says what holds for now (what narrows the hikes, the season's offer, where to tap for the Panorama) and stays until it no longer does. What's part of a page (loading, a card that can't be loaded) stays in the page.
- **Layers** is a short sheet: tiles to tap, the base maps each with a piece of the map, the others with the symbol the map draws; a notification says for a few seconds what the one just tapped shows. A layer without a tile isn't drawn (`phoneLayers.ts`).
  **Legend**, a page of its own beside More layers, says what the lines, areas and signs on the map now mean, and has the scale (`legendGroups.ts`: a new layer needs its entry there, a test checks it).
  The common ones are always there (of the base maps Light, Winter and Satellite; the two national maps are in More layers). The others are behind **More layers**, in groups by what they're for; one switched on there joins the short sheet. One that needs a closer zoom
  says so. The weather's layers aren't there: they have their own button.
- **Conditions**, beside Layers, is to find where to go by the weather and the light: a panel from the bottom like the others (in a wide window under the button), but the map stays free to move and its hikes to tap. Its conditions (weather, sun, clouds,
  fog, snow, wind; fresh snow and avalanches where the activity has them), several together, the mountains' shadows with them or alone, a day, an hour (from the same ones whatever is on, so that switching a layer never moves the time; greyed out with only snow or avalanches; ▶ plays them) and what the colours are, under the title (last in a wide window), so that the tiles stay where they are when it changes; Legend, right of the title, shows or hides it. It has its own day (`mapWeather.ts`), so looking round doesn't
  move the plan's; Plan this hike takes it over. The canton bubbles make room for it. Fresh snow is measured, the same whatever the day; the avalanche bulletin shows only for the days it's valid. On a phone a hike's card lies over it; the button brings it up again. Closed, it stays on the map, with a label at the bottom (`WeatherLabel.tsx`) for what and when: a tap brings the panel back, its × or the panel's Turn off clears the map; opened again, it's as it was left (kept in the browser).
- **My location** is switched off for now (`shared/features.ts`).
- In a **wide window** what's opened slides in from the bottom, **under the list**, which stays, with the open one marked and in sight. The bar between them is dragged to give either more room (`mobile/SplitBar.tsx`; double click: as at first), kept in the browser. Picked on the map beside a plan, it has the whole column, over the plan.
- A hike opens as a **card**: its route (start → end), four figures, Plan this hike, Add to favourites and Share. Details opens the rest of it.
  Its buttons are one even grid, each with an icon and words. 3D is the map's, so it's at the top, beside Layers. Closed, it goes back to the list it came from.
- **Closing**: on a phone what's opened (a sheet, a card, a panel, a full screen view) has no ×, but a handle at its top (`shared/Handle.tsx`): dragged down it closes, or a card that's open whole folds first (dragged past half its height
  it closes at once). A tap on it closes too, or folds and unfolds a card. In a wide window it's still a ×. So does **Map** in the tabs, tapped again on the map (the one on top first). What isn't a panel keeps its ×: a notification, the search.
- A **webcam** opens as a card too (`panels/WebcamPanel.tsx`): its picture from edge to edge and its site.
  Its handle closes it, without folding. A tap on the picture shows it full screen, with four buttons, up, down, left and right, to the closest one north, south, west and east, and a small map of Switzerland that says where it is (a tap on it goes to the closest one there); there a tap hides everything but the picture, and Back closes it.
- A **place** (a hut, a restaurant, a fountain…) opens in the same card (`panels/PlacePanel.tsx`), with photos of it in place of the picture, if there are any.
- A **viewpoint** opens in the same card (`panels/LookCard.tsx`, shared): the panorama from there, turned with a finger, in place of the picture; full screen has the same buttons and small map.
- **Plan** has one hike at a time, in four steps, Day, Travel, Check, Ready, kept in the browser. Without a hike: a day first,
  each with a small map of the weather over Switzerland (where to go is still open), then three suggested hikes for it, as the cards in Hikes, each with the day's weather and temperature on its last line.
- In **Travel** each way shows what it goes with (`ui/trip/RideIcons.tsx`): the SBB's logo for every train, PostBus's only for its own buses, a plain bus for others, a lift, a boat, a tram.
- **Share**, on a card, sends a picture with the link (`sharing/picture.ts`): the hike, ride or ski trail on the map, its figures and its profile.
- **Share the day** sends the same picture with the day: the hike on swisstopo's map (credited on it, as its terms ask), what Check warns of, and the overview with a key to its bar, and the connections there and back with their lines, in the app's light or dark look.
- The **activity** is asked once, on the first visit, and is in the menu (the logo) afterwards. When the season turns, a notification offers the other hiking, once.

## To do later

- **Credits** of the panorama's map (a viewpoint, the Panorama): taken off for now. swisstopo, OpenStreetMap and Mapzen / AWS Open Data have to be
  named there again, on one small line that doesn't pop up over the view.

## In a wide window

From 721 px (`useWide.ts`, `styles/wide.css`) it's the same app and the same components, with the map always there:

- One **column** on the left has it all: the logo and the search, two tabs (Hikes, Plan; no Map), and under them the list, the plan or what's opened. The
  map starts beside it, so nothing on the map is ever under the column.
- What's **opened**, from the list or on the map (a hike, a ride, a webcam, a place), comes up under the list, or over the plan, whole; closed, that's back as it was,
  scrolled where it was. Only the Panorama is on the map.
- The **planned hike** stays on the map beside Plan, with its trains.
- The mouse on a row of the list, or on a good hike's card, lights up that hike on the map.
- On the map: 3D, Layers and Conditions at the top right, + and − at the bottom right.
- The sheets are dialogs, but the menu opens under the logo, Layers under its button, and Filters in the column, with the map free to use beside them. Sort by is a plain list.
