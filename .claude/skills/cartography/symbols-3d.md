# Cartography: 3D symbols

## Abstraction

- "3D maps are not meant to be realistic 3D representations of the real world": the cartographic rules of
  abstraction, symbolization and generalization still apply (Goralski 2009, quoted by Sieber et al. 2019).
- Photorealism is mostly not suited to pinpoint the characteristics of a theme: a creek or a trail would hardly be
  recognized in a forest area (Sieber et al. 2019).
- A cartographic style for 3D builds on the 2D cartographic rules (Imhof 1965) and on non-photorealistic computer
  graphics (Sieber et al. 2019).
- Terrain models should be high-resolution, smoothed TINs (low-poly height fields), and relief shading smoothed and
  enhanced (Sieber et al. 2019).

## Häberling's 19 propositions

Häberling's propositions of design principles for 3D maps (ICC 2005), close to their wording:

Abstraction degree
1. A map-like symbolization of area and linear map objects allows a familiar and well interpretable 3D map.
2. Volumetric 3D map symbols improve the perspective perception of a 3D map.
3. 3D symbols for point map objects are well suited for image-like representations.
4. Image-like 3D symbols may consist of simple geometric shapes.
5. Topographic map objects can have a natural-realistic appearance, but they must not be photo-realistic.
6. Structural patterns could be useful textures for area map objects.
7. Structural patterns must not be designed too dense and fine.
8. Structural patterns must have a good colour contrast to the terrain.

Dimension degree
9. Exaggerating the elevation model emphasizes the character of the terrain.
10. Map objects must be sized so they can be clearly identified in the foreground as well as in the background.
11. Linear and point map objects must not be so large that they cover too much of the terrain.
12. Map objects must be sized so they don't hide too much of each other.
13. Point map objects could be sized larger than linear or area map objects.
14. Point map objects must not look too dominant.

Camera
15. An inclination angle of 45° on average is preferable for looking at a 3D cartographic landscape model.

Lighting
16. The lighting of the landscape model must come mainly from the side or slightly from ahead.

Atmospheric effects
17. A neutrally coloured background without sky structure generally fits a perspective view of a cartographic 3D
    landscape model well.
18. Even without haze, a 3D map is recognized in perspective.
19. Adding slight haze improves depth perception in a perspective view.

## Occlusion and clutter

From Semmo, Trapp, Döllner et al. 2012:

- Digital 3D maps suffer from occlusion (overlapping 3D geometry hides map content), visual clutter (with
  perspective, distant objects shrink until they are no longer recognized as single objects) and insufficient use of
  screen space.
- The size and resolution of the display, together with human vision, set a minimum size for a map element: below
  it, the element can't be told apart from its surroundings.
- To reduce visual complexity, abstract the data to the spatial and thematic granularity the task needs (level of
  abstraction), and combine photorealistic and non-photorealistic rendering to emphasize the relevant information
  and leave out the less relevant.
- Cartography-oriented techniques for 3D: colorization, edge enhancement, labeling, waterlining, symbolization,
  landmark abstraction. Multi-perspective views can reduce occlusion and use screen space better.

## Sources

- Häberling (ETH Zurich), *Cartographic design principles for 3D maps – A contribution to cartographic theory*, ICC
  2005: https://dev.icaci.org/files/documents/ICC_proceedings/ICC2005/htm/pdf/oral/TEMA3/Session%206/CHRISTIAN%20HAEBERLING.pdf.
  Also published as Häberling, Bär, Hurni, *Proposed Cartographic Design Principles for 3D Maps*, Cartographica
  43(3), 2008.
- Sieber, Eichenberger, Hurni (ETH Zurich), *3D Carto-Graphics – Principles, Methods and Examples for Interactive
  Atlases*, ICA Abstracts 1, 2019: https://ica-abs.copernicus.org/articles/1/338/2019/.
- Semmo, Trapp, Döllner et al. (HPI Potsdam), *Towards Comprehensible Digital 3D Maps*, 2012:
  https://hpi.de/fileadmin/user_upload/fachgebiete/doellner/publications/2012/PSTD2012/PSTD_2012_SOMAP.pdf.
