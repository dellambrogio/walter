# Cartography: colours

## 1. Light and muted ground, strong figure

- The base map and the washes over it (relief, snow, fog, wind, clouds, shadows) are light, desaturated and of
  low contrast. Only small things are saturated: routes, the selected trip, stops, icons, live values. The rule of
  thumb: the smaller the feature, the stronger its colour. A large area in a strong colour drowns everything on
  it.
- Use strong colour for few things. When everything is bright, nothing stands out. A new layer's colours start
  muted and become stronger only if the layer is the figure (see [z-index.md](z-index.md), section 2).
- A wash on top (light, shade, fog, clouds) stays translucent, and its colour doesn't change the hue of what is
  under it more than it must. Prefer a change in lightness (a grey, a white, a dark blue-grey) to a strong hue.

## 2. Natural conventions: keep them

Readers know these from the Swiss national maps. Don't reuse them for something else:

- Water is blue: lakes, rivers, glaciers' blue-white. Forest and vegetation are green. Rock and scree are grey.
  Settlements and buildings are a neutral warm grey. Snow is white or a very light blue.
- Swiss hiking trails follow the signposts: yellow for hiking trails, white-red-white for mountain hiking trails,
  white-blue-white for alpine routes. Winter hiking trails are pink.
- Public transport follows its own operators' and swisstopo's colours where they exist. The selected trip has
  Walter's magenta (`#a8329b`), a hue no natural feature uses, so it always reads as "yours".
- Warm colours (red, orange, yellow) come forward, cool ones (blue, blue-green, grey) recede. Use warm colours for
  the figure and for warnings. Use cool colours for the ground.

## 3. Relief and elevation: the Swiss style

- Imhof's principle is **higher is brighter**: light and natural colours that go from a cool, light grey-green or
  blue-green in the valleys through light olive and yellowish tones to white on the peaks. Don't use the older
  "higher is darker" or "higher is more saturated, ending in red" scales (Hauslaub, Peucker): they look heavy and
  compete with the symbols.
- **Aerial perspective**: low, flat land gets cool, bluish or greenish tones with little contrast, as if seen
  through haze. High land gets more contrast and warmer light. This makes the relief read in depth (Imhof; Jenny
  and Hurni 2006).
- **Lit and shaded slopes**: slopes facing the light get a warm yellowish tone. Slopes in shadow get a cool
  blue-purple or grey-purple, not black. Flat land gets no yellow (it would look like a field of colour, not a
  slope). The light comes from the top left (north-west) on a north-up map, so the relief isn't seen inverted.
- Relief shading stays a background. It is softer where the map has much to show, and it never hides a label or a
  trail.

## 4. Colour scales by kind of data

Pick the scale from the data, not from taste (Brewer, ColorBrewer):

- **Sequential**, for values from low to high (snow depth, rain, cloud cover, gradient): one hue, or a few
  neighbouring hues, with lightness doing the work. Light is little, dark is much. The reader must be able to tell
  the order from lightness alone.
- **Diverging**, for values around a meaningful middle (temperature around 0 °C, a change around zero, above or
  below normal): a light middle and two dark ends in contrasting hues. Put the middle where it means something,
  not just in the middle of the range.
- **Qualitative**, for kinds (types of route, of vehicle, of place): different hues of similar lightness. Use
  pairs of the same hue (dark and light) for related kinds. Keep strong accents for the few classes that matter,
  never for unimportant ones.
- A rainbow scale (red-orange-yellow-green-blue) is allowed for continuous fields readers expect it on, such as
  weather. When used, vary the lightness on the red-orange-yellow end, leave out yellow-green (it is confused
  with orange), and for values around a middle leave out green: red, orange, yellow, light blue, dark blue, with
  the yellow-blue turn at the middle (Brewer, after Jenny and Kelso 2007).
- Fewer classes read better: on a map that changes (a forecast you scrub through, an animation) use 3 to 5 classes
  with easy names (low, medium, high) (Harrower 2003).

## 5. Readable by everyone

- About 8% of men (and 0.4% of women) confuse reds and greens. They also confuse dark green, brown, orange and dark
  red (all olive), pale blue, turquoise and purple (all pale violet-blue), and saturated purple and blue (Jenny and
  Kelso 2007). Don't let a meaning depend on telling these apart.
- Never use red against green for good and bad, open and closed, or yes and no. Use blue against orange or red,
  or purple against green, and add lightness, a shape or a word.
- A pair that must be told apart differs in lightness, not only in hue. Check by looking at it in greyscale.
- Back every colour code with a second channel: a shape for points, a dash pattern or a width for lines, a pattern
  for areas, and a label or a tooltip. A well-designed symbol is read without the legend.
- Check a new colour scheme with a colour-blindness simulator (Color Oracle, or the browser's DevTools emulation of
  vision deficiencies) before you call it done.

## 6. On screen

- Text and thin lines need contrast with whatever is under them: a halo (casing) of the background's colour
  around dark text, or a light halo around coloured lines that cross the relief or a wash.
- On a screen, use brighter colours and thicker lines than you would on paper (Harrower 2003). Check both on a
  phone in daylight: low-contrast pastels disappear there.
- The map has a light base. A colour picked against a white page may vanish on the relief, the snow or the clouds:
  check it where it will be drawn, on the busiest place it can go.

## Sources

- Jenny, Hurni (ETH Zurich), *Swiss-Style Colour Relief Shading Modulated by Elevation and by Exposure to
  Illumination*, The Cartographic Journal 43(3), 2006:
  https://mail.colororacle.org/berniejenny/pdf/2006_JennyHurni_SwissStyleShading.pdf. Imhof's "higher is
  brighter", aerial perspective, warm sunlit and purple shaded slopes, flat land without yellow.
- Jenny (ETH Zurich), Kelso, *Color Design for the Color Vision Impaired*, Cartographic Perspectives 58, 2007:
  https://cartographicperspectives.org/index.php/journal/article/view/cp58-jenny-kelso. Confused colours,
  alternative visual variables, annotation, Brewer's rainbow fixes.
- Brewer, ColorBrewer, scheme types: https://colorbrewer2.org/learnmore/schemes_full.html. Sequential, diverging and
  qualitative schemes.
- Harrower, *Tips for Designing Effective Animated Maps*, Cartographic Perspectives 44, 2003:
  https://cartographicperspectives.org/index.php/journal/article/download/cp44-harrower/pdf/2665. Few, easy classes;
  brighter colours and thicker lines on screen.
- swisstopo, conventional signs of the national maps: https://shop.swisstopo.admin.ch/en/accessories-and-teaching-aids/legends.
- Imhof, *Cartographic Relief Presentation* (1965, English 1982): the source of the Swiss style the papers above
  describe.
