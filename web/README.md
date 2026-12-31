# Walter, phone first

The new version of Walter, on its own: it started as a copy of `app/` with a new interface (`src/ui/mobile/`), and shares no code with it, so a
fix there has to be made here too. It reads the same data (`data/processed/static`) and isn't deployed: https://heywalter.ch/ is `app/`.

```bash
just dev-web    # http://localhost:5180/, and on the address it prints for a phone in the same Wi-Fi
npm run build && npm run lint && npm test
```

The test cases to go through by hand are in [testcases.md](testcases.md).

## How it behaves

- It has a **part** of what `app/` has: no drawing, Panorama, own activities or specialist layers.
  The panels of a ride, a ski trail and one of My Hikes are sheets as in `app/`, with their Flyover, Panorama and
  Edit; their weather (with the choice of the day) and the day there are Plan's cards.
- Controls are only at the **top** (Walter's logo, which is the menu, search, My location, Layers) and at the **bottom** (the tabs Map, Hikes, Plan; the second
  is named after the activity), never at the sides. North up is there only while the map is turned. Buttons say what they are in words.
- **Map and Hikes are for finding** a hike, by what it is: canton, length, views, distance. **Plan is for the day**: weather, trains, snow,
  closures. A control about the day doesn't go in the first two. What's closed today is on the hike's card too.
- **Search** is a lens on Map; tapped, it's a box over the whole row. In Hikes the box is always there. Plan has none: the logo is in its title's row.
- Zoomed out, the map has a bubble per canton with its number of hikes. What narrows the hikes (canton, filters, search) is in a strip above
  the tabs, with × to clear it: never narrowed without saying so.
- **Layers** is a short sheet, and the legend: each row has the symbol the map draws. A layer without a row isn't drawn (`phoneLayers.ts`).
- A hike opens as a **card**: its route (start → end), four figures, Plan this hike, Add to favourites and Share. Details opens the rest of it.
  Its buttons are one even grid, each with an icon and words. 3D is the map's, so it's at the top, beside Layers. Closed, it goes back to the list it came from.
- **Plan** has one hike at a time, in four steps, Day, Travel, Check, Ready, kept in the browser. Without a hike: a day first, then
  three good hikes for it.
- The **activity** is asked once, on the first visit, and is in the menu (the logo) afterwards. When the season turns, a strip offers the other hiking, once.
