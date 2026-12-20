---
name: cartography
description: Walter's cartography rules for the map, drawn from ETH Zurich (Imhof, Hurni, Jenny, Häberling) and the animated-map literature. Covers the z-index (what is drawn over what), colours, 2D symbols, 3D symbols and animations. Use before adding or restyling a map layer, choosing a colour or colour scale, drawing an icon or marker, adding a 3D model or extrusion, animating something on the map, or deciding where a feature sits in the stack, and when asked how something on the map should look or move.
---

# Cartography

Walter's map follows the Swiss school of cartography (Imhof, and Hurni's Institute of Cartography and
Geoinformation at ETH Zurich): a calm, light reference map that stays in the background, and a few strong
symbols for what the reader came for. The rules come in five files. Read the ones the task touches before
changing the map:

| File | Read it when you |
| --- | --- |
| [z-index.md](z-index.md) | add a layer or move one above or below another |
| [colours.md](colours.md) | pick a colour, a colour scale, a wash or an opacity |
| [symbols-2d.md](symbols-2d.md) | draw or size an icon, a marker, a line style or a label |
| [symbols-3d.md](symbols-3d.md) | add or change a 3D model, an extrusion, the terrain, the camera or the light |
| [animations.md](animations.md) | make something move, fade or change over time, or move the camera |

## What all five share

- **Purpose first.** Every choice serves what the reader is doing right now: planning a hike or a trip, on the
  day it's for. What doesn't help with that goes in the background, fades, or goes away.
- **Figure and ground.** The reference map is the ground. It is light, muted and fine. The theme the reader chose
  is the figure. It is darker, more saturated and bolder. Colour, size, the z-index and motion are all used to
  keep that difference ([z-index.md](z-index.md), section 2).
- **Abstraction, not realism.** A map shows what matters and leaves the rest out, in 2D and in 3D alike.
  Photorealism hides the theme: in a realistic forest you can't find the trail (Sieber, Eichenberger, Hurni 2019).
- **Readable by everyone.** Colour never carries a meaning on its own. Lightness, shape, size, a pattern or a
  label always say it too, for the 1 in 12 men who confuse red and green (Jenny and Kelso 2007).
- **Exceptions.** An exception is fine when the map's purpose needs one. Write why next to the code, so the next
  change doesn't undo it.

When you change one of these rules, change it in its file, and keep its source in that file's Sources section.
