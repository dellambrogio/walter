# The map

The map is `map/MapView.tsx`; each layer's hover and tap are in its own module in `web/src/layers/`. How things look is the cartography skill's.

## A tap

| On | Opens |
| --- | --- |
| A **hike**, one of **My Hikes**, a **ride**, a **ski trail** or **sledge run** | its [card](card.md) |
| A **webcam**, a **viewpoint**, a **place**, a **cross-country centre**, a **closure** | its card |
| An **SAC hut**, a **lift**, a **car sharing** station, an **avalanche** region or accident | its website, in a new tab |
| A **canton's bubble** | its hikes: the map goes there and the list has only them |
| **Nothing** | on a phone folds a whole card to its short one |

- **One thing opens, the one on top**: a sign over any line under it, one of My Hikes over a hike, a hike over the lifts and the areas (`iconAt` in `layers/stages.ts`).
- With a plan open in a wide window, a tap on nothing leaves it as it is.
- **Tooltips only with a mouse**; on a touch screen the card says it all.

## What's picked

- It stands out: outlined, its whole route as a halo, its start and end marked; the other hikes and the trails step back.
- **The map is moved to show it clear of the card**: above it on a phone, beside the column in a wide window. A card sets its height in `--sheet-peek` for that.
- What a card points at shows on the map: the profile's spot, a stop, the trains.
- The webcam, viewpoint or place open in its card always shows its sign (`layers/openSign.ts`).

## Zooming

- **Zoomed out**, on the flat map (not in 3D): a bubble per canton with its number of hikes (`mobile/CantonBubbles.tsx`), and the routes. They make room for Conditions.
- **Signs keep their distance**: of two that would touch, the more important stays and the other shows from closer (`layers/declutter.ts`, `map/layerOrder.ts`).
- Webcams and viewpoints: the best ones first, more of them zooming in, all from zoom 13; one that shows stays.
- A layer that needs a closer zoom says so in a notification.

## 3D

- **3D** at the top right tilts the map and raises the mountains; again, flat. The hike stays open.
- In 3D there are no canton bubbles: zoomed out it has the routes.

## The first view

- **A new visitor starts on a real hike** (ride, ski trail), open on the map in 3D once the Welcome is closed, by Start or Skip (`app/firstOuting.ts`): a good one near the start station, 1½ to 4½ hours and open;
  without a station one at a famous place. A notification says which of the two. Never all of Switzerland in 3D.
- **Who was here before**, without a link: the flat map round the start station, or Switzerland without one.
- **North up** is there only while the map is turned.

## Rules

- **Nothing moves by itself** on the map: no vehicles, animals, rain or drifting clouds. Only Play in Conditions, which the visitor starts.
- **The trail comes first**: signs give way rather than hide it.
- **The map isn't moved** without a reason the visitor gave: something picked, a place searched, Show on the map.
