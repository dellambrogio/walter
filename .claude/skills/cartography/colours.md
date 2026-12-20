# Cartography: colours

## Relief and elevation: the Swiss style

From Jenny and Hurni 2006:

- Hypsometric colour sequences had different principles: "higher is darker" (Hauslaub 1864), and saturation
  increasing with elevation, ending in red (Peucker 1898). In contrast, Imhof proposes relatively light and more
  natural colours, following the principle "higher is brighter".
- Imhof covers low-lying flat planes with relatively cold greenish or bluish colours, to simulate aerial
  perspective (the effect of haze and other particles in the atmosphere).
- In Imhof's sequence, colours on sunlit slopes go with elevation from blue-green, to green or olive, then yellow or
  olive-yellow, and end with white. On shadowed slopes they go from green-purple to olive-purple and blue-purple.
- Imhof's colour scale for small-scale maps ranges with increasing elevation from a light grey-blue-green by light
  olive to brownish-reddish yellow tones, and finally to white.
- A strong colour contrast between yellow sunlit slopes and purple shadowed slopes enhances the three-dimensional
  effect. Sunlit slopes get saturated yellow. Flat areas are masked, to avoid yellow colouration in even lowlands.
- Aerial perspective also strengthens shades and contrast at the highest peaks.

## Colour schemes by kind of data

From Brewer (ColorBrewer):

- **Sequential** schemes suit ordered data from low to high. Lightness steps dominate: light colours for low
  values, dark colours for high values.
- **Diverging** schemes put equal emphasis on mid-range critical values and the extremes at both ends. The middle
  class is light, and the two extremes are dark with contrasting hues. The critical break can be moved to fit the
  data.
- **Qualitative** schemes suit nominal or categorical data. Hue makes the main differences between classes, with
  lightness changing only a little. Paired schemes give light and dark pairs of one hue for related categories.
  Accent colours are for small, important classes, never to emphasize unimportant ones.

## Colour vision impairment

From Jenny and Kelso 2007:

- About 8% of men, and 0.4% of women, confuse colours in the red-green part of the spectrum. Maps should be designed
  so they are clear to them too.
- Red-green impaired readers can tell apart only a small number of colours. They confuse dark green, brown, orange
  and dark red (all seen as olive-green tones), less saturated blue, turquoise and purple (all pale violet-blue), and
  saturated purple and various blues. Be wary of pairing these colours, especially in diverging schemes.
- A diverging red-green scheme is seen as shades of olive-green: lightness still shows the intensity, but not the
  type (for example approval or rejection). A purple-green scheme is legible to them.
- Qualitative mapping can combine problem hues as long as they differ in saturation and lightness (dark red, bright
  green). Overlay hatching can sometimes avoid problem combinations.
- Rainbow schemes are preferred by many readers. To accommodate red-green impaired readers (Brewer): vary lightness
  on the red-orange-yellow end; leave out yellow-green, to avoid confusion with orange; for bipolar data, leave out
  green and use red, orange, yellow, light blue and dark blue, with the yellow-blue turn at the pivot point of the
  data.
- Use colours with strong contrast, and add other visual variables (shape, size, pattern) so every reader can tell a
  symbol apart without the legend. Also simplify the design, and annotate the map directly where readers might be
  confused. Interactive maps can show tooltips or labels on demand.
- Check a design with a simulator of colour-impaired vision, such as Color Oracle.

## On screen

From Harrower 2003:

- On screen, use brighter colours, thicker line weights and less detailed base maps than on paper.
- On animated maps, legends with few, easy classes (high, medium, low) whose colours are easy to remember. Familiar
  techniques such as dark-equals-more colour schemes speed up learning.

## Sources

- Jenny, Hurni (ETH Zurich), *Swiss-Style Colour Relief Shading Modulated by Elevation and by Exposure to
  Illumination*, The Cartographic Journal 43(3), 2006:
  https://mail.colororacle.org/berniejenny/pdf/2006_JennyHurni_SwissStyleShading.pdf.
- Jenny (ETH Zurich), Kelso, *Color Design for the Color Vision Impaired*, Cartographic Perspectives 58, 2007:
  https://cartographicperspectives.org/index.php/journal/article/view/cp58-jenny-kelso.
- Brewer, ColorBrewer, scheme types: https://colorbrewer2.org/learnmore/schemes_full.html.
- Harrower, *Tips for Designing Effective Animated Maps*, Cartographic Perspectives 44, 2003:
  https://cartographicperspectives.org/index.php/journal/article/download/cp44-harrower/pdf/2665.
