---
name: cartography
description: Walter's cartography rules for the map's z-index (what is drawn over what). Use before adding a map layer, moving one above or below another, or deciding where a new kind of feature sits in the stack, and when asked what should be drawn over what.
---

# Cartography: z-index

A layer's place in the stack decides what it can hide. The order must keep every layer readable: nothing on top
may hide what's beneath it in a way the reader doesn't want (ETH Zurich, Institute of Cartography, Panchaud et al.
2015). Decide a layer's place by comparing it with its neighbours, pair by pair, with the rules below in this
order. A later rule settles ties left by an earlier one.

## 1. Geometry: rasters and areas, then lines, then points

- From the bottom up: rasters and continuous fields (relief shading, snow depth, wind, fog), then areas
  (polygons), then lines, then points and symbols. A point on a line or in an area must never be hidden by
  them, and a line must never be hidden by an area. This is the ETH rule of thumb: rasters and polygons are drawn
  first, then lines, then points.
- 3D objects go over 2D symbols: something that stands up from the map (a vehicle, a hiker, an extruded or
  upright model) is drawn above the flat symbols it moves over.
- Among points of different sizes, bigger ones go under smaller ones, so the small ones stay visible.

## 2. Ground: background, middle ground, figure

- Every layer has a role (figure-ground, a Gestalt principle). The **background** is the reference map and the
  washes that give context. The **middle ground** is the supporting themes. The **figure** is the map's subject,
  what the reader came for.
- Background goes under middle ground, and middle ground goes under figure. The reference base map always goes
  under the thematic layers drawn on it.
- An area layer of low priority, or one off the map's topic, belongs to the background. The map's main layers,
  and the theme the reader chose, belong to the figure.
- The z-index alone doesn't make a figure: the figure also needs contrast. That means darker points and lines,
  large differences in brightness, and thick lines over thin ones. A wash that sits on top (light, shade, fog)
  must stay translucent, so the layers beneath it still read.

## 3. Within one layer theme: from general to specific

- Light and shadow (shading, cast shadows) go over the colour of the ground, and under everything drawn on it.
- Weather and other conditions over the land (snow, wind, fog, clouds) go over the terrain, and under the routes
  and places the reader acts on.
- Boundaries go over the washes, and under the routes.
- A line's casing (halo, outline) goes directly under the line.
- Within a group, the more important and the more specific go higher. A network's main lines go over its minor
  ones, and the main stations over the minor stops.

## 4. State: what the reader is acting on goes on top of its group

- The selected, highlighted or hovered feature goes above the rest of its group. The user's own content (their
  hikes) goes above the matching published content (official routes).
- Something being drawn or edited goes above the finished map. Something that moves (animation) goes above what
  stands still.

## 5. Labels

- Text goes above the areas and lines it names, so it is never covered by them: the base map's labels sit above
  every background and middle-ground layer, and above the routes.
- Only the active figure may go over the labels: what's being drawn, what moves, and the few symbols the map
  exists to show right now (weather, live values). Even these should hide as few labels as possible.

## Exceptions

An exception to these rules is fine when the map's purpose needs one. For example, the relief may be moved under
the base map while it's shown on its own. Say why next to the layer in the stack, so the next change doesn't undo
it.

## Sources

- Panchaud, Iosifescu Enescu, Hurni (ETH Zurich, Institute of Cartography and Geoinformation), *Sharing
  Cartographic Knowledge with the Crowd: on the Complexity of Cartographic Rules*, ICC 2015:
  https://icaci.org/files/documents/ICC_proceedings/ICC2015/papers/11/fullpaper/T11-551_1428593896.pdf. It covers
  the drawing order by geometry and theme, and figure-ground.
- Esri, drawing order: points over lines over polygons, depending on the map's purpose. Reference layers are drawn
  over operational layers, and base layers under them.
- Mapbox, layer rendering order: draped layers (fill, line, hillshade, raster) are drawn under symbols:
  https://docs.mapbox.com/help/troubleshooting/layer-rendering-order
