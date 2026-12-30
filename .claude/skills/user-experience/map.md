# The map

What a hover and a click on the map do, and how what's picked shows. The code is `app/src/ui/map/MapView.tsx` (the
map, the drawn hike, the selection, the photos) and each layer's own module in `app/src/layers/` (its hover and click);
what each mode lets a click do is in `ui/modes/mode.ts` ([mode.md](mode.md)).

## A click

| On | Opens |
| --- | --- |
| A **stage** | its [panel](panel.md) (Detail) |
| One of **My Hikes** | its panel; it lies above the stages and wins the click, but for an icon's |
| A **ski trail** or **sledge run** (listed) | its panel |
| A **cycling**, **mountain bike** or **skating route** | its panel, at the stage clicked if it has stages: the stage outlined, or the whole route; no tooltip. On a shared road the line drawn on top, the others listed in the panel |
| A **webcam**, a **place**, a **cross-country centre** | its panel |
| A **closure** or detour (trail or route) | the closure's panel; on a route's own line, the route's, which lists it |
| An **SAC hut**, a **lift**, a **car sharing** station, an **avalanche** region or accident | its website (the hut's, the lift's or its timetable, mobility.ch, the bulletin, the SLF's accident list), in a new tab |
| A **photo's** icon | that photo, enlarged |
| **Nothing** | closes the stage open (back to Navigation) |

- **What's drawn on top wins**, hover and click: an icon (a webcam, place, hut, car sharing station, centre or avalanche accident) over any
  line under it, a stage or one of My Hikes (`iconAt` in `layers/stages.ts`); one of My Hikes over a stage; a stage over
  the lifts, the ski trails, the areas and the tooltips of the stops and the snow.
  One exception: a weather symbol, drawn over the icons but doing nothing on a click, gives its hover to the icon under it.
- On a phone, a tap that lowers a sheet to its card is only that: the stage stays open.
- **The mode decides first** ([mode.md](mode.md)): in Edit a click adds a point, in the Panorama it moves the point.

## A hover

- On a stage: it thickens, and a **tooltip** says the route, from → to, its length and time (a star if a favourite, a ✓ if done).
  The layers with a tooltip (places, webcams, My Hikes, avalanche regions…) show theirs; what can be clicked gets the
  hand.
- **No tooltips on a touch screen** (a tap would leave one stuck; the panel says it all), nor while drawing or in the
  Panorama.
- A result hovered in the list is highlighted on the map the same way.

## What's picked

- **The selected stage** outlined, its **whole route** as a soft halo; **Whole route** (`#route=`) draws all its stages.
  Its start and end, and the stops near them, marked.
- **With a hike open, the rest steps back**: the red and yellow hiking trails to about a third of their strength, the other hikes and My Hikes to
  about half (their numbers less, to stay readable), a hovered one and the open one's own route at full. Not while drawing, which goes by the trails.
- **The favourites** with a gold outline from afar, a gold star on their number from zoom 10 (one without a number keeps the outline). The starred cycling, mountain bike and skating routes and stages have the outline at every zoom, with their layer on.
- **What the panel points at** shows on the map: the profile's spot, a stop and its trail end, the connections' line,
  a photo's place and the way it looked.
- **Photo icons** along the hike: none below zoom 11, smaller when zoomed out, one hidden where it would touch another
  (no counts; a click always opens its photo).
- **A place found** in the search: the map fits it (an area whole, a point close up), its pin there while the search
  names it.
- The map fits what's picked **clear of the panel**: on a wide screen beside it, on a phone above its card, the mini
  dock and the dock, and below the search.

## Signs that would touch

- Flat, below zoom 16, two signs, or a sign and a name, keep 4 px between them: the more important one stays, the other shows from closer
  (hidden, never moved). Huts first, then stations, viewpoints, webcams, stops, and the other places (`ui/map/layerOrder.ts`,
  `layers/declutter.ts`). From zoom 16 they all show.
- The webcam, place or centre open in its panel always shows (`layers/openSign.ts`).

## The webcams, zooming

- Zoomed out, the best ones show, spread evenly over the map: a better picture first, then the more touristic place.
  One without a picture (a link) shows only from zoom 13.
  Zooming in adds more, all of them from zoom 13 (`data/webcam/levels.py`, worked out with the data).
- **One that shows stays** while zooming in, and zooming back gives the same ones. In 3D a webcam never gives way to a place
  name or another symbol; flat, it gives way below zoom 16 as the other signs do (Signs that would touch). The one open in its panel shows at every zoom.

## The viewpoints, zooming

- As the webcams: zoomed out the best ones show, spread evenly over the map, zooming in adds more, all of them from
  zoom 13, one that shows stays, and the one open in its panel shows at every zoom. Best by a score: how far one sees, the
  peaks in sight and how high it stands, then how known it is and how touristic the place (`data/viewpoint/`).

## Drawing (Edit)

- The cursor a **(+)** over the whole map; a click adds a point, routed along the trails.
- A point is **dragged** to move it; **Alt+click** removes it (a (−) shows with Alt held); a right-click, or a tap on
  a touch screen, opens its menu. A handle halfway along each leg drags or clicks a new point in between.
- The **start** green with a ▶, the **end** a chequered flag.

## Rules

- **The map's limits**: zoom 6 (Switzerland and its neighbours) to 18 (a house, a path's turns).
- **A click opens one thing**, the one on top; a click that opens nothing closes the stage open.
- **What moves** (vehicles, hikers, skiers, the rider on an open cycling, mountain bike or skating route, clouds, rain) follows Animate map ([dock.md](dock.md)); it stands still under the Flyover.
