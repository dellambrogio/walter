# Cartography: labelling

## What to label

- Rank the features by importance first; the labels' visual hierarchy follows that ranking (Axis Maps).
- Add enough labels to support the map's purpose, without clutter. Thematic maps are often labelled less densely than
  general reference maps (Axis Maps).
- Names should be neither evenly dispersed nor densely clustered (Jahn and Freeman 1983).

## Type

- Larger and bolder type, capitals and strong colours promote a label; smaller type, letter spacing and muted colours
  such as grey demote it (Axis Maps). Too much bold makes the map heavy, too much italic is hard to read (Ordnance
  Survey).
- Use few fonts, and vary size, colour or spacing instead (Ordnance Survey): at most one serif and one sans serif
  (Axis Maps).
- By convention, serif is for natural features and sans serif for man-made ones; water is blue and italic; area
  features are in capitals (Axis Maps; Ordnance Survey).
- At small sizes on screen, a sans serif is usually the best choice (Axis Maps). Prefer a large x-height, and letters
  that tell I, l and 1 apart (Penn State).
- On screen, no label smaller than about 9 to 10 pt. Ranks in small type differ by at least 2 pt (Axis Maps).
- Use the font's own bold and italic, not ones simulated by the software (Penn State).

## Legibility

- Keep a strong contrast between text and background, and avoid placing text over map detail (Ordnance Survey).
- Where text must cover detail, put a halo behind it. A halo in the background's colour separates the text from the
  lines below without drawing attention. An outline drawn over the letters is worse (Penn State).
- Keep the halo small enough not to hide important detail (Ordnance Survey).
- A name overlaps no other name and no point feature. Where it crosses a line, the line is interrupted, not the name
  (Jahn and Freeman 1983).

## Placement

- A label must clearly belong to its feature, with no other feature between them (Ordnance Survey).
- Text is horizontal unless it follows a line or an area, and never upside down (Ordnance Survey).

**Points**

- First above and to the right (Imhof 1975, in Jahn and Freeman 1983), then below right, above left, below left
  (Axis Maps; Ordnance Survey). Directly to the left or right is the least preferred (Ordnance Survey).
- Close to the point, but with a minimum distance, and without extra letter spacing (Jahn and Freeman 1983).
- On the same side of a river or boundary as the place itself. Towns on the coast are named in the water, inland ones
  entirely on land; no name straddles the two (Ordnance Survey).

**Lines**

- Alongside and parallel to the line, not touching it, on a fairly straight or gently curved stretch (Ordnance Survey).
  Above a horizontal line, and not near its ends (Jahn and Freeman 1983).
- Repeat the name along a long line instead of spreading its letters (Jahn and Freeman 1983; Ordnance Survey).
- Contour labels interrupt their line (Ordnance Survey).

**Areas**

- Inside the area, with the letters spread to show its extent, but still read as one word. Label small areas like
  points (Ordnance Survey).
- Follow the area's shape, leaving about one and a half letter spaces at both ends. If horizontal does nearly as well,
  prefer horizontal. Text that isn't horizontal is curved, by no more than 60 degrees (Jahn and Freeman 1983).

When space is tight, a leader line can link a label to its feature (Ordnance Survey).

## Interactive maps

Labels stay consistent while the map moves (Been, Daiches and Yap 2006):

1. Except when sliding in or out of view, no label vanishes when zooming in or appears when zooming out.
2. While a label is visible, its position and size change continuously.
3. Except when sliding in or out of view, no label vanishes or appears when panning.
4. Which labels show, and where, depends only on the current scale and view, not on how the reader got there.

These are the authors' premises, not findings from a user study.

## In 3D

- Labels parallel to the screen are easier to read and to search in dense scenes. Labels lying in the 3D world are tied
  more clearly to their feature, but get occluded and can be hard to read (Vaaraniemi et al. 2012, citing Chen et al.
  and Polys et al.).
- For 3D navigation maps, the experts consulted led to screen-parallel labels in the bird's-eye view, and labels in the
  world close to the ground (Vaaraniemi et al. 2012).
- For a label behind an object, making the object transparent around the label keeps it readable. In a study with 24
  people, 86% saw this as an improvement over drawing the label on top (Vaaraniemi et al. 2012).

## In Mapbox and MapLibre styles

- Labels that collide are hidden by default (`text-allow-overlap: false`). `text-variable-anchor` tries several
  positions in the order given, so that more labels show (Mapbox).
- When labels collide, the layer later in the style has the better chance to show (Mapbox). Within a layer, the lower
  `symbol-sort-key` is placed first (MapLibre).
- `text-optional: true` keeps the icon when only its text collides (MapLibre).
- `text-halo-width` can be at most a quarter of the font size (MapLibre).

## Sources

- Imhof (ETH Zurich), *Positioning Names on Maps*, The American Cartographer 2(2), 1975, pp. 128-144. Not read
  directly: its rules are quoted here from Jahn and Freeman.
- Jahn, Freeman, *A Program for Automatic Name Placement*, Auto-Carto 6, 1983:
  https://cartogis.org/docs/proceedings/archive/auto-carto-6/pdf/a-program-for-automatic-name-placement.pdf.
- Axis Maps, *Cartography Guide, Labeling and text hierarchy in cartography*: https://www.axismaps.com/guide/labeling.
- Ordnance Survey, *Guide to cartography, Text on maps*:
  https://docs.os.uk/more-than-maps/geographic-data-visualisation/guide-to-cartography/text-on-maps.
- Penn State, GEOG 486, *Typographic Design*: https://courses.ems.psu.edu/geog486/book/export/html/7.
- Been, Daiches, Yap, *Dynamic Map Labeling*, IEEE InfoVis 2006: https://cs.nyu.edu/visual/home/pub/infovis06.pdf.
- Vaaraniemi, Freidank, Westermann, *Enhancing the Visibility of Labels in 3D Navigation Maps*, 2012:
  https://www.cs.cit.tum.de/cg/research/publications/2012/enhancing-the-visibility-of-labels-in-3d-navigation-maps.
- Mapbox, *Optimize map label placement*: https://docs.mapbox.com/help/dive-deeper/optimize-map-label-placement/.
- MapLibre Style Spec, *Symbol layers*: https://maplibre.org/maplibre-style-spec/layers/#symbol.
