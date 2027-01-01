# The cards

What's picked opens in a card: on a phone over the bottom of the map, in a wide window whole, in the column, under the list ([screen.md](screen.md)).

## Something to walk, ride or ski

A hike, a ride, a ski trail or sledge run, one of My Hikes, and a cross-country centre: all in `mobile/WayCard.tsx`.

- **Short**: what it is with a dot in its colour ("Trans Swiss Trail, stage 3 of 32"), its name (start → end), up to four figures, **Choose a day**, or **Plan for Sun 3 Jan** once one is selected ([plan.md](plan.md)), Details, Fly along it, Share (Add to favourites in place of Fly along it where there is no flyover).
- **Whole** (**Details**, or its handle pulled up): also Mark as hiked, Add to favourites, what's closed on the way today, the profile, the way in words, Good to know, SchweizMobil ↗.
- **No weather and no trains**: they're in the plan.
- **⇄** beside the name swaps start and end, where that makes sense: not on a round trip, a one-way route, a ski trail nor one of My Hikes.
- **A route of several days** has See the 8 stages; a day is planned for a stage. A centre can't be planned.
- **The profile** points at its spot on the map, and the map back at it.
- One card at a time. Another one picked takes its place.

## Something to look at or stop by

A webcam, a viewpoint, a place (a hut, a restaurant, a fountain…): all in `panels/LookCard.tsx`.

- What it is, with a dot in its layer's colour, and its height; its name; its **picture from edge to edge**; under it what's known, its links and the credit.
- **A webcam**: its latest picture, 360° ones swiped sideways. A tap shows it [full screen](full-screen.md).
- **A viewpoint**: the panorama from there, turned with a finger. No photos.
- **A place**: photos of it from Wikimedia Commons, swiped sideways, each with its author and licence; without any, no picture. Then its opening hours, Website ↗ and Wikipedia ↗.
- It's always short: its handle closes it, without folding.

## A closure

`panels/ClosurePanel.tsx`: closed or a detour, where, why, how long, and the canton's links.

## Rules

- **Always credited** as the licence asks, on the card itself.
- **What isn't known isn't there**: no empty row, no "unknown".
