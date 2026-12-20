# Cartography: 2D symbols

Flat symbols on the map: icons and markers, lines, areas and labels.

## 1. Match the visual variable to the data

Bertin's visual variables are position, size, shape, lightness (value), hue, orientation and texture. Each can say
some things and not others:

- **Kinds** (a hut, a stop, a webcam; a train, a bus): shape and hue. Never size or lightness, which say "more".
- **Order and amounts** (a big or small station, strong or light wind, deep or thin snow): size and lightness.
  Size is the only one that reads as a quantity (twice as big, twice as much). Hue doesn't make an order.
- **Direction** (wind, a one-way route, a slope): orientation, an arrow.
- Keep the link between symbol and data logical: a bigger symbol is more of something, a darker one is more
  intense, a dashed line is less certain or less built (a path, not a road).

## 2. Point symbols

- Use simple, closed shapes that are read at a glance: a circle is the default (no orientation, compact). Use a
  square, a triangle or a diamond for a second and third kind.
- A pictogram must be understood without the legend (a cable car, a hut, a camera). If it needs explaining, it is
  the wrong pictogram. Keep it to a few strokes. Detail is lost at 16 to 24 px.
- Each family of icons has one style: the same stroke width, corner radius, fill and halo. A new icon is drawn
  like its neighbours.
- A symbol has a light halo or a white disc behind it when it sits on the relief, a wash or a busy base map.
- Sizes grow with the zoom, within a range (as Walter's icons do with `icon-size` interpolated by zoom): readable
  when zoomed out, never larger than needed when zoomed in. The more important kind is bigger (a centre is bigger
  than a stop). Bigger symbols go under smaller ones ([z-index.md](z-index.md), section 1).
- Symbols that would overlap are thinned out by priority (collision), not piled up. The most important stay.
- Use the screen's space for the symbols the reader came for. Show minor ones only when zoomed in.

## 3. Lines

- Width says importance or amount, dash pattern says kind or certainty, colour says theme. Don't use width for a
  kind: it reads as more or less.
- A line that crosses the relief, washes or other lines has a casing (a halo of a light colour, a little wider than
  the line), drawn directly under it.
- The selected or highlighted line is wider and gets a stronger casing. The others stay as they were, or fade
  ([z-index.md](z-index.md), section 4).
- Lines get thinner as you zoom out, and minor lines go away before main ones.
- Label lines that would otherwise depend on colour alone (several routes, transport lines): a name or number on
  the line is clearer than a legend (Jenny and Kelso 2007).

## 4. Areas

- Areas are light fills with an outline, or an outline only. A strong fill is only for a small area that is the
  figure.
- Areas that overlap use translucent fills or patterns (hatching), so both read.
- A pattern must not be too dense or fine, and must contrast with what's under it.

## 5. Labels

- Labels go over areas and lines ([z-index.md](z-index.md), section 5), with a halo of the background colour.
- Use few type sizes and weights, and keep their meaning: bigger and bolder is more important. Italics are for
  water and nature, upright for places and works of people (the Swiss convention).
- Labels are placed so their feature is clear: points get a label to the upper right if there's room, lines get it
  along the line, areas inside the area.
- On screen, use larger text than on paper (at least 10 to 11 px for minor labels, 12 px and up for names that
  matter) (Harrower 2003).

## 6. Legends and tooltips

- Every symbol on the map is in the legend, or explains itself in its tooltip on hover or tap.
- A tooltip says what it is, the value with its unit, and where it comes from (as Walter's wind tooltip does:
  speed, gusts, source).

## Sources

- Bertin, *Sémiologie graphique* (1967): the visual variables. Summarized in Penn State's GEOG 486, *Symbol Design:
  Visual Order and Categories*: https://courses.ems.psu.edu/geog486/book/export/html/637, and Axis Maps,
  *Cartography Guide, Visual variables*: https://www.axismaps.com/guide/visual-variables.
- Jenny (ETH Zurich), Kelso, *Color Design for the Color Vision Impaired*, Cartographic Perspectives 58, 2007:
  https://cartographicperspectives.org/index.php/journal/article/view/cp58-jenny-kelso. Shape, line pattern and
  annotation as alternatives to colour; symbols read without the legend.
- Harrower, *Tips for Designing Effective Animated Maps*, Cartographic Perspectives 44, 2003:
  https://cartographicperspectives.org/index.php/journal/article/download/cp44-harrower/pdf/2665. Larger text and
  thicker lines on screen.
- Häberling (ETH Zurich), *Cartographic design principles for 3D maps*, ICC 2005: patterns not too dense or fine,
  with good contrast (propositions 6 to 8). See [symbols-3d.md](symbols-3d.md).
- swisstopo, conventional signs of the national maps: https://shop.swisstopo.admin.ch/en/accessories-and-teaching-aids/legends.
