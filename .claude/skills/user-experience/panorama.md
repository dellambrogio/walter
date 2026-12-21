# The panorama

Seeing what's visible from a point: the view at eye level, the peaks named. It's the Panorama mode
([mode.md](mode.md)). The code is in `app/src/ui/panorama/` (`usePanorama.ts`: picking, the marker, Escape;
`PanoramaPanel.tsx`: the view; `PanoramaButton.tsx`; `mirror.ts`: the main map's style copied; `view.ts`: the camera)
and the peaks in `app/src/ui/lookat/`.

## Starting it

- From a route's **mini dock** (a stage's, a trail's, one of My Hikes'): the Panorama button, pressed again to close.
  Then **picking**: a bar on top says "Click where the panorama looks from" ("Tap" on a touch screen), with Cancel; a
  crosshair over the map.
- From a **viewpoint's panel**: straight to the view from there, no picking.
- Only from Navigation or Detail; Draw and Preview close it.

## The panel

- **Panorama**, with its ×, and the view: a second map of its own, at eye level, 2 m above the ground, on the aerial
  photos alone in the main map's light (the hour picked), with its sky. The main map's layers (trails, stops,
  webcams…) aren't in it.
- **The peaks seen are named** in the view.
- **Looking round**: drag, the arrow keys, or the ‹ › buttons (45° each); **nearer**: the wheel, or + and −.
- It opens **facing the peak that stands out most** (the highest in the view, the far ones favoured a little), unless
  turned by hand meanwhile.
- The ground that can't be loaded says so in the view.

## On the main map

- A **marker**: a person in a wedge, turned the way the view faces and as wide as it sees; it follows as the view
  turns.
- **A click on the map, or dragging the person, moves the point**; the view keeps facing the same way.
- The map stays usable, but nothing opens from a click: the webcam, place, closure and My Hikes panels wait.

## Ending it

- Its **×**, **Cancel** while picking, **Escape** (not while typing), or the mini dock's Panorama button again.
