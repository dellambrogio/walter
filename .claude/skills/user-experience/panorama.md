# The panorama

Seeing what's visible from a point: the view at eye level, the peaks named. It's the Panorama mode
([mode.md](mode.md)). The code is in `app/src/ui/panorama/` (`usePanorama.ts`: picking, the marker, Escape;
`PanoramaView.tsx`: the view; `PanoramaPanel.tsx`: its panel; `PanoramaButton.tsx`; `mirror.ts`: the main map's style copied; `view.ts`: the camera)
and the peaks in `app/src/ui/lookat/`.

## Starting it

- From the **mini dock** of a trail or one of My Hikes (not a stage's): the Panorama button, pressed again to close.
  Then **picking**: a bar on top says "Click where the panorama looks from" ("Tap" on a touch screen), with Cancel; a
  crosshair over the map.
- A **viewpoint** has its own, in its panel and full screen (below): no picking, no Panorama mode.
- Only from Navigation or Detail; Draw and Preview close it.

## A viewpoint's

- **In its panel**, the panorama or the photos, by the mini dock's **Panorama** and **Photos**, one shown at a time: the panorama first (Commons' photos
  are often poor); without photos, Photos is greyed out, saying why. On the map only the **wedge**, on the viewpoint's icon. On a phone its
  map is made only once the sheet is up.
- It **opens on the best view** from there, 60° wide: the high peaks that stand out and how far one sees, within the direction
  OpenStreetMap gives, if any (`data/viewpoint/view.py`), whichever way the map faces.
- **Full screen** (in the mini dock, and on the view): the one the panel shows over the whole window, without a switch
  (`panels/ViewpointCarousel.tsx`), in the same frame as a webcam full screen (`panels/Carousel.tsx`), so both work the same:
  North, East, South, West (or the arrow keys, or W A S D: the same everywhere here, with Shift too) to the closest viewpoint that way, at least 1 km away (nearer the view is
  nearly the same); **Go there** to the map; the minimap; × or Escape, the panel and the map on the last one shown.
  To change between them, the panel's mini dock; the one picked is kept from one viewpoint to the next (one without photos
  shows its panorama). The photos one at a time, ‹ › or a swipe for the next, each credited under the name.
  In the panorama the **other viewpoints in sight** (up to 15 km, not behind a ridge) are marked where they are with the
  layer's purple eye (`SpotMarkers.tsx`), name and distance on hover; a click goes there. Of two that would overlap, the nearer. Not in the panel's small view.
  In the panorama, drag, ‹ › (at the sides) or Shift and the arrow keys to look round (with the photos, Shift and ← → for the next; in the
  webcams' full screen they slide the picture); each viewpoint gone to opens on its own best view, not the way the last one faced.

## The panel

- **Panorama**, with its ×, and the view: a second map of its own, at eye level, 2 m above the ground, on the aerial
  photos alone in the main map's light (the hour picked), with its sky. The main map's layers (trails, stops,
  webcams…) aren't in it.
- **The peaks seen are named** in the view.
- **Looking round**: drag (calmly: sideways the scene moves two thirds as far as the pointer, up and down an eighth), the arrow keys, or the ‹ › buttons (45° each); **nearer**: the wheel, or + and −.
- It opens **facing the peak that stands out most** (the highest in the view, the far ones favoured a little), unless
  turned by hand meanwhile.
- The ground that can't be loaded says so in the view.

## On the main map

- A **marker**: a person in a wedge, turned the way the view faces and as wide as it sees; it follows as the view
  turns.
- **A click on the map, or dragging the person, moves the point**; the view keeps facing the same way.
- The map stays usable, but nothing opens from a click: the webcam, place, closure and My Hikes panels wait.

## Ending it

- Its **×**, **Cancel** while picking, **Escape** (not while typing; the panel behind it stays, and while the marker is dragged it only puts it back), or the mini dock's Panorama button again.
