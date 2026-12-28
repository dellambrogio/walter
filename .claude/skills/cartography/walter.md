# Cartography: Walter's own guidelines

Walter's internal rules, where they go beyond the sources in the other files or differ from them. Where a rule here
and a source disagree, this file wins for Walter's map. Each rule says whether it **adds to** the sources (they
don't cover it) or **differs** from them.

## Z-index

What the map's stack (`app/src/ui/map/layerOrder.ts`) follows, besides [z-index.md](z-index.md):

- **Adds to.** 3D objects go over 2D symbols: something that stands up from the map (a vehicle, a hiker, an
  upright or 3D model) is drawn above the flat symbols it moves over.
- **Adds to.** Within a theme, from general to specific:
  - light and shadow (shading, cast shadows) go over the colour of the ground, and under everything drawn on it;
  - weather and conditions over the land (snow, wind, fog, clouds) go over the terrain, and under the routes and
    places the reader acts on;
  - boundaries go over the washes, and under the routes;
  - a line's casing goes directly under the line;
  - a network's main lines go over its minor ones, the main stations over the minor stops.
- **Adds to.** State: the selected, highlighted or hovered feature goes above the rest of its group. The user's own
  content (their hikes) goes above the matching published content (official routes). Something being drawn or
  edited goes above the finished map. Something that moves goes above what stands still.
- **Differs.** Labels: the base map's names are in two groups, on each side of our point symbols and route numbers.
  - The names of towns and villages go above them, so the place itself always reads.
  - The minor names (hamlets, peaks, roads, the base map's own points) go above every background and middle-ground
    layer and above the routes, but under our symbols. They don't touch a symbol: a hamlet's name moves to another
    side of its place, and a name with no room is hidden.
  - Only the active figure goes above all names: what's being drawn, what moves, and the few symbols the map exists to
    show right now (weather, live values).
- **Differs.** The 3D buildings are the reference map, so they go under the routes and points, against "3D over
  2D".
- An exception is written next to its layer in the stack, so the next change doesn't undo it.

## Labels and signs: distance and halo

- **Adds to.** On the flat map, below zoom 16, two signs, or a sign and a name, keep at least 4 px between them
  (`app/src/layers/declutter.ts`). The more important one stays: huts, then stations, viewpoints, webcams, stops, and the
  other places (their order in the stack). The other is hidden, never moved, as a sign marks its spot, and shows from
  closer; from zoom 16 all show. The one open in its panel always shows. In 3D: see 3D symbols below.
- **Adds to.** On the light and winter maps, the names of places, peaks and points have a halo in the background's
  colour, 95% opaque, 2 px wide (3 px close up) and hardly blurred (`app/src/basemap/names.ts`), so it interrupts the
  lines behind the letters. No box behind a name: it would hide more of the map.

## Colours

- **Adds to.** Magenta (`#a8329b`) is the user's own content: My hikes, a hike being drawn. Nothing else uses it.
- **Adds to.** The picked trip has a colour no other line or point uses: dark teal (`#0f5257`).
- **Adds to.** Cross-country ski trails are turquoise (`#0a9d95`), so they stand out on the snow depth's blues.
- **Adds to.** The places' signs have five colours, one per family, not one per kind: brown (`#7a3b1d`) to sleep and
  eat, blue (`#1f8fd6`) for water, violet (`#6a45c9`) for what there is to see (webcams too), green (`#6a9a2a`) for a
  rest outdoors, grey-blue (`#5d6b78`) for services. The pictogram says the kind. A new kind joins a family. A test
  (`app/src/layers/signs.test.ts`) keeps them apart, also with red-green colour blindness.
- **Adds to.** Snow depth is a sequential scale, each class darker than the one before (pale blue to dark violet).
  A test checks it.
- **Adds to.** The avalanche regions keep the European danger scale's colours, and show their level as a number, as
  the see-through colours are hard to tell apart.

## 3D symbols

- **Adds to.** In 3D, the point symbols (stops, huts, centres, places) don't overlap: the far ones that
  collide give way, so they don't pile up towards the horizon (`app/src/layers/declutter.ts`). Not the webcams and the
  viewpoints: each has a zoom it shows from, which keeps them apart (`data/webcam/levels.py`).
- **Differs.** With a time picked, the 3D sky takes the colours of that hour (sunrise, dusk, night): showing the
  light of the hour is the point of the feature. By day the sky is neutral. The Panorama, meant to look like the
  real view, has its own sky.
- **Differs.** The base map's relief is lit from the north-west, from swisstopo's tiles: looking south, the light
  comes from behind. It can't be changed per view. With a time picked, the relief is lit from where the sun is.
