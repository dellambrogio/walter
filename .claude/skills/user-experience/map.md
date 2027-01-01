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
- **The selected hike, Plan's, is on the map in every tab**, outlined too, also when its layer is off or the filters leave it out; with another one open it steps back with the rest. A tap on it opens its card. A tap on another only opens that one's card: **Plan this hike** is what selects it, or the tab Plan when [nothing is planned](plan.md). The map isn't moved for it.
- What a card points at shows on the map: the profile's spot, a stop, the trains.
- The webcam, viewpoint or place open in its card always shows its sign (`layers/openSign.ts`).

## Zooming

- **Zoomed out**, on the flat map (not in 3D): a bubble per canton with its number of hikes (`mobile/CantonBubbles.tsx`), and the routes. They aren't there in Weather.
- **Signs keep their distance**: of two that would touch, the more important stays and the other shows from closer (`layers/declutter.ts`, `map/layerOrder.ts`).
- Webcams and viewpoints: the best ones first, more of them zooming in, all from zoom 13; one that shows stays.
- A layer that needs a closer zoom says so in a notification.

## 3D

- **3D** at the top right tilts the map and raises the mountains; again, flat. The hike stays open.
- In 3D there are no canton bubbles: zoomed out it has the routes.

## The first view

- **A new visitor starts on their region**: once the Welcome is closed the map goes into 3D, to the region round the start station, or on Switzerland without one. No hike (ride, ski trail) is opened for them.
- **Who was here before**, without a link: the flat map round the start station, or Switzerland without one.
- **At least one hike (ride, ski trail) of the list is whole in that first region**: with none round the station, it's widened to the one that takes the least (`app/startRegion.ts`).
- **North up** is there only while the map is turned.

## Rules

- **Nothing moves by itself** on the map: no vehicles, animals, rain or drifting clouds. Only Play in Weather, which the visitor starts.
- **The trail comes first**: signs give way rather than hide it.
- **The map isn't moved** without a reason the visitor gave: something picked, a place searched.
