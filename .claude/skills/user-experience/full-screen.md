# Full screen

What covers the whole window. On a phone each closes with its handle at the top or with Back, in a wide window with × or Escape; the map and the card are then as they were.

## A webcam, a viewpoint

- One frame for both (`panels/Carousel.tsx`): the picture or the panorama, four buttons **north, south, west, east** to the closest one that way (the arrow keys too), and at the bottom a small map of Switzerland with where it is; a tap on it goes to the closest one there.
- The buttons say only the way: the name is at the top once there. A tap on the picture hides everything but it.
- The map button at the top goes to where it stands on the map; closed, the card is the last one shown.
- A viewpoint opens on its best view, not the way the last one faced. The other viewpoints in sight are marked in it (`panorama/SpotMarkers.tsx`).

## The Panorama

- What's visible from a point, the peaks named (`panorama/`, `lookat/`): from a ski trail's card. A notification says to tap the map where to look from, with Cancel.
- Then a panel with the view; on the map a person with a wedge turned the way it faces. A tap on the map, or dragging the person, moves the point.
- It opens facing the peak that stands out most. Dragged, or with the arrow keys, it turns.

## The Flyover

- **Fly along it**, in a card (My Hikes: a whole one): along the route in 3D, at the plan's times if there is one (`modes/flyover/`). In a link it's `mode=preview`.
- Play, the speed, a slider along the way, the clock. **Layers**: light, shadows, fog, clouds, rain and snow, buildings, trees, folded away on a phone.
- It has its own weather, moving: the only place in Walter where it does.
- A long flight can be saved as a video in a wide window. With reduced motion there is no Play: the slider moves it.
