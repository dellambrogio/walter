# Photos

What the trail looks like, from people who walked it. The code is `app/src/ui/route/StagePhotos.tsx` (the photos and
the viewer) and `app/src/ui/map/photoSpacing.ts` (their icons on the map); a place's photos are in its panel
(`panels/PlacePanel.tsx`).

## Where they come from

Switzerland Tourism's (when credited), then Wikimedia Commons' and Mapillary's street-level ones taken on the trail,
together from start to end. In an activity that has the stage's photos (an action, [activity.md](activity.md)).

## On the map

- **An icon where each was taken** (a small camera), along the open hike; a street-level one with a wedge the way the
  camera looked, turning with the map ([map.md](map.md)).
- None below zoom 11, smaller when zoomed out, one hidden where it would touch another (no counts, no groups).
- A **click opens that photo**, enlarged.

## The viewer

- The photo **over everything**, its title, the **credit** (© the author and the source) and where it is
  in the stage's photos ("3 / 12").
- **‹ ›** for the photo before or after (its neighbour along the trail); a click outside, its × or **Escape** closes
  it (only the photo, not the panel).
- While a photo shows, **its place is pinned** on the map, and which way it looks when known.

## Rules

- **Always credited**, as the licence asks, wherever a photo shows. Mapillary's with its logo, linked to the photo there
  (`MapillaryLogo.tsx`: only its own colours, never altered).
- **The trail first**: icons give way rather than hide it.
- Photos that can't be found or reached leave nothing behind: no empty frame, no error.
- A place's photos (Wikimedia Commons) scroll sideways in its panel. A viewpoint has none: its panorama shows the view.
