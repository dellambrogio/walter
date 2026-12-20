# Cartography: 3D symbols

The 3D view: the terrain, extruded buildings, upright and 3D models (vehicles, hikers, clouds), the camera and the
light. 3D cartography builds on the 2D rules (abstraction, symbolization, generalization) and on non-photorealistic
rendering. A 3D map is not a realistic copy of the world (Sieber, Eichenberger, Hurni 2019, after Goralski 2009).

## 1. Abstraction

- Areas and lines keep their 2D, map-like symbols, draped on the terrain: a familiar symbolization makes a 3D map
  easy to read (Häberling, proposition 1). Trails, routes and boundaries are draped, not floating.
- Volumetric (solid) symbols help the reader see the perspective (2). Use them for point features: 3D symbols suit
  points well (3), and they can be made of simple geometric shapes (4).
- Topographic objects may look natural, never photorealistic (5). Walter's buildings are one neutral warm grey with
  a vertical gradient, not textured photos. Its vehicles are miniatures, not detailed models.
- Patterns on areas are not too dense or fine, and contrast well with the terrain (6 to 8).

## 2. Size: near and far

- Objects are big enough to be told apart in the foreground and in the background (10). In perspective, far
  objects shrink until they become clutter, so either keep a minimum screen size or leave the far ones out.
- Lines and points don't cover too much of the terrain (11), and don't hide each other (12).
- Points may be larger than lines and areas (13), but they must not dominate the map (14).
- Walter's rule for moving symbols: a readable minimum size when zoomed out, growing to their natural real-world
  size when zoomed in (`tripVehicles.ts`). Keep this for any new 3D symbol.

## 3. Billboards or models

- A symbol that must be read from any angle (an icon, a label, a hiker, a hanging cabin) stands up and faces the
  camera (a billboard: `icon-pitch-alignment: 'viewport'` or `billboard: true`).
- A symbol that lies on the ground (a train on its track, a car on its road, wind arrows, a selected stop's disc)
  lies flat on the map (`pitch-alignment: 'map'`), so it follows the ground and its direction reads.
- A solid 3D model is for what stands up and has a shape worth seeing from the side. It goes over the flat symbols
  it moves over ([z-index.md](z-index.md), section 1).

## 4. Occlusion

- In 3D the terrain and models hide what's behind them. What the reader is following (their trip, the selected
  feature, its label) must never be hidden for long: draw it over the terrain, or show it through (a faded or
  outlined part behind a ridge).
- Buildings and other solids hide labels and lines: keep them translucent enough (Walter's are at 0.9 opacity),
  under the trails and labels, and only from the zoom where they help (14 for buildings).

## 5. Camera

- For a 3D view of the landscape, the camera's tilt is about 45° on average (Häberling 15; 30° to 45° is the
  usual range). Steeper loses the overview and adds occlusion. Flatter loses the relief. Walter's 3D view eases to
  its terrain pitch when the terrain is switched on, and back to 0 when it's off.
- The camera moves smoothly and briefly between views ([animations.md](animations.md)), never jumps unless asked.

## 6. Terrain

- A light vertical exaggeration brings out the character of the terrain (Häberling 9). Walter uses 1.2 at hiking
  scales. Keep it low: too much distorts slopes, which matter for hikers.
- The terrain mesh is smooth (no stair steps or spikes), with relief shading that is smoothed and enhanced, not raw
  (Sieber et al. 2019).

## 7. Light, sky and haze

- The light comes mainly from the side or a little from the front, never from behind the viewer, which flattens
  the relief (Häberling 16).
- A neutral background without a structured sky fits best behind a 3D map (17). If there is a sky, it is plain and
  light, and doesn't draw the eye.
- The map reads in perspective even without haze (18). A light haze toward the horizon helps depth (19): cooler,
  lighter and lower in contrast in the distance, like aerial perspective in 2D ([colours.md](colours.md),
  section 3). Never so much that the far part of the route disappears.
- Shading of 3D symbols comes from the same light as the terrain's shading, so they belong to the same scene.

## 8. Labels in 3D

- Labels stand up and face the camera (viewport-aligned), at a constant screen size, so they are readable at any
  angle and distance.
- Far labels are thinned out first. Labels hidden by the terrain are hidden, not drawn through mountains, except
  the label of what the reader is following.

## Sources

- Häberling (ETH Zurich), *Cartographic design principles for 3D maps – A contribution to cartographic theory*, ICC
  2005: https://dev.icaci.org/files/documents/ICC_proceedings/ICC2005/htm/pdf/oral/TEMA3/Session%206/CHRISTIAN%20HAEBERLING.pdf.
  The 19 propositions numbered above. Published as Häberling, Bär, Hurni, *Proposed Cartographic Design Principles
  for 3D Maps*, Cartographica 43(3), 2008.
- Sieber, Eichenberger, Hurni (ETH Zurich), *3D Carto-Graphics – Principles, Methods and Examples for Interactive
  Atlases*, ICA Abstracts 1, 2019: https://ica-abs.copernicus.org/articles/1/338/2019/. Abstraction over
  photorealism; 3D builds on 2D rules; smoothed terrain and relief shading; the near-far problem.
- Semmo, Trapp, Döllner et al. (HPI Potsdam), *Towards Comprehensible Digital 3D Maps*, 2012:
  https://hpi.de/fileadmin/user_upload/fachgebiete/doellner/publications/2012/PSTD2012/PSTD_2012_SOMAP.pdf.
  Occlusion and visual clutter from perspective, minimum size of a map element, reducing visual complexity.
